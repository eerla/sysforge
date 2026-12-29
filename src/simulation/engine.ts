import {databaseGroups,validatePairs,type Pair} from "./databaseGroups.ts";
import {usedBytes} from "./components.ts";
import type { Call, Challenge, Context, Kind, Origin, Registry, Request, Result, Workflow } from "./types";
import { Broker, Receiver, type ReceiverKey, type Task } from "./broker.ts";
import { Quota, QuotaLog } from "./quota.ts";

export type Copy = { id:string; kind:Kind; online:boolean; value?:string; remainingMs:number|null };
type RecordsView = ReadonlyMap<string,Readonly<{value:string; expires:number; origin:Origin}>>;
export type StorageFrame = { time:number; stores:ReadonlyMap<string,RecordsView> };
export type Hop = { frame?:StorageFrame; key?:string; failure?:string; storage?:Copy[]; kind?:Kind; node: string; from?: string; ms: number; action: string };
export type Trace = { steps: Hop[]; result?: Result; elapsedMs: number };
type Job = {
  enqueuedAt?: number;
  source?:string;
  gate?:Task["gate"];
  task?:Task;
  origin?:Origin;
  trace?: Trace;
  syncFailure?: string;
  pendingRelays?: number;
  relayResult?: Result;
  request: Request;
  arrival: number;
  app?: string;
  workflow?: Workflow;
  call?: Call;
};
type Runtime = Context & {
  pair?:Pair;
  starts?:Map<string,number>;
  broker?:Broker;
  inputs:string[];
  forcedDown:boolean;
  enabled:boolean;
  id: string;
  kind: Kind;
  online: boolean;
  queue: Job[];
  credit: number;
  inFlight: number;
  serviceSlots: number;
  sequences: Map<number,number>;
};

type Graph = Pick<Challenge, "nodes" | "edges" | "available" | "databasePairs">;

function buildGraph(challenge: Graph, registry: Registry) {
  const nodes = new Map<string, Runtime>();
  function node(id: string) {
    const n = nodes.get(id);
    if (!n) throw new Error("Unknown node " + id);
    return n;
  }
  for (const spec of challenge.nodes) {
    const { id, type, config: overrides = {} } = spec;
    if (!id || nodes.has(id)) throw new Error("Invalid or duplicate node " + id);
    if (!challenge.available.includes(type) || !Object.hasOwn(registry,type))
      throw new Error("Unsupported component " + type);
    if(spec.pair&&!challenge.databasePairs)throw Error("Database pairs unavailable");
    const defaults = registry[type].defaults;
    const config = { ...defaults, ...overrides };
    for (const [field,value] of Object.entries(config)) {
      if (!Object.hasOwn(defaults,field) || !Number.isSafeInteger(value) ||
          value < (field === "queueLimit" || field === "capacity" ? 0 : 1))
        throw new Error("Invalid setting " + id + "." + field);
    }
    const seed = Object.entries(spec.seed ?? {});
    const userKeys=new Set(spec.userKeys);
    if (seed.length > (config.entries ?? Infinity)) throw new Error("Seed exceeds cache capacity");
    nodes.set(id, {
      id, kind: type, pair:spec.pair, config, online: true, now: 0, serviceSlots: 0, credit: 0, sequences: new Map(),
      starts:type==="scheduler"?new Map():undefined,
      broker:type==="queue"?new Broker():undefined,inputs:[],forcedDown:false,enabled:true,
      quota:type==="limiter"?new Quota():undefined,
      queue: [], cursor: 0, targets: [], inFlight: 0, healthy: target => node(target).online,
      outstanding: target => node(target).queue.length + node(target).inFlight,
      store: new Map(seed.map(([k,value]) => [k,{value,origin:userKeys.has(k)?"You":"Sample",expires:config.ttlMs ?? Infinity}])),
      metrics: {received:0, started:0, finished:0, rejected:0, hits:0, misses:0, evictions:0, peakQueue:0},
    });
  }
  for (const [from,to] of challenge.edges) {
    const a = node(from), b = node(to);
    if (a.targets.includes(to)) throw new Error(`${from} is already connected to ${to}.`);
    if (!registry[a.kind].outputs.includes(b.kind))
      throw new Error(`${from} cannot connect directly to ${to}. Select ${from} to see available connections.`);
    // A paired store counts as one logical dependency.
    const conflict = a.targets.find(id => {
      if (a.kind === "traffic") return true;
      if (a.kind !== "app" || node(id).kind !== b.kind) return false;
      return b.kind !== "database" || (node(id).pair?.peer !== to && b.pair?.peer !== id);
    });
    if (conflict) {
      const existing = a.targets.filter(id => node(id).kind === node(conflict).kind).join(" + ");
      throw new ConnectionConflict(`${from} already uses ${existing}. Disconnect ${from} → ${existing} before connecting to ${to}.`);
    }
    a.targets.push(to);
    b.inputs.push(from);
  }

  validatePairs(nodes);
  return nodes;
}

export class ConnectionConflict extends Error {}

export function createSimulation(challenge: Challenge, registry: Registry,
  options: {queueTimeoutMs?: number; onSuccess?: (latencyMs:number)=>void;
    onFinish?: (request:Readonly<Request>,result:Readonly<Result>,arrivalMs:number,finishMs:number)=>void} = {}) {
  const nodes = buildGraph(challenge, registry);
  const groups=databaseGroups(nodes);
  for(const n of nodes.values()) n.storage=challenge.storage?.[n.kind];
  const checks=challenge.available.includes("limiter")?new QuotaLog():undefined;
  // Keep a stable working set per source, independent of dispatch and health.
  const targetsBySource=new Map<string,string[]>();
  function trafficKeys(source:string){
    const cached=targetsBySource.get(source);
    if(cached) return cached;
    const reachable=new Set([source]);
    const manual=new Set<string>(), samples=new Set<string>();
    let fallback:string|undefined;
    for(const id of reachable){
      const n=nodes.get(id)!;
      for(const target of n.targets) reachable.add(target);
      if(n.kind!=="database"||groups.isReplica(n.id)) continue;
      for(const [key,item] of n.store){
        if(item.origin==="You") manual.add(key);
        else if(item.origin==="Sample") samples.add(key);
        else fallback??=key;
      }
    }
    const keys=manual.size?[...manual]:samples.size?[...samples]:fallback===undefined?[]:[fallback];
    targetsBySource.set(source,keys);
    return keys;
  }
  const node = (id: string) => {
    const n = nodes.get(id);
    if (!n) throw new Error("Unknown node " + id);
    return n;
  };
  function copies(key:string):Copy[] {
    const result:Copy[]=[];
    for(const n of nodes.values()){
      if(n.kind!=="cache" && n.kind!=="database" && n.kind!=="object") continue;
      const item=n.store.get(key);
      const current=item && item.expires>now ? item : undefined;
      result.push({id:n.id,kind:n.kind,online:n.online,value:current?.value,
        remainingMs:current && Number.isFinite(current.expires)?current.expires-now:null});
    }
    return result;
  }

  // Only manual traces keep history. Components replace entries on write,
  // so untouched stores and individual values can be shared between steps.
  let history:Map<string,RecordsView> | undefined;
  function capture():StorageFrame {
    history ??= new Map();
    for(const n of nodes.values()){
      if((n.kind==="cache" || n.kind==="database" || n.kind==="object") && !history.has(n.id))
        history.set(n.id,new Map(n.store));
    }
    return {time:now,stores:new Map(history)};
  }
  function record(job:Job,id:string,action:string,from?:string,failure?:string) {
    job.trace?.steps.push({node:id,kind:nodes.get(id)?.kind,from,action,failure,
      ms:now-job.arrival,storage:copies(job.request.key),key:job.request.key,frame:capture()});
  }

  // One management operation per distinct dependency, through an actual owner.
  // Apps sharing the same backing store form a coordination group.
  function owners(app:Runtime,dependency:Kind,shared:Kind) {
    const backing=app.targets.find(id=>node(id).kind===shared);
    const byTarget=new Map<string,string>();
    for(const peer of [app,...nodes.values()]){
      if(peer.kind!==app.kind || (peer!==app && (!backing || !peer.targets.includes(backing)))) continue;
      for(const id of peer.targets){
        if(node(id).kind!==dependency) continue;
        const previous=byTarget.get(id);
        if(!previous || !node(previous).online) byTarget.set(id,peer.id);
      }
    }
    return [...byTarget.values()];
  }
  const paths = new Map<string,number>();
  function forward(from: Runtime, to: string, job: Job) {
    const key = JSON.stringify([from.id,to]);
    paths.set(key,(paths.get(key) ?? 0)+1);
    if (job.trace) record(job,to,job.call?.action ?? "route",from.id);
    enqueue(node(to),job);
  }
  let profile=0;
  let schedule=challenge.schedule;
  let activeLoad:NonNullable<Challenge["workloads"]>[number]|undefined;
  let loadMs=0;
  function effectiveRate(n:Runtime){
    const factor=n.kind==="traffic"?activeLoad?.factor?.(loadMs)??1:1;
    return n.config.capacity*factor*(schedule?.rate?.(n.kind,now)??1);
  }
  let outageTarget:string|undefined;
  const historyPoints:{ms:number;ready:number;arrivals:number}[]=[];
  let receiver:Receiver|undefined;
  const retired:{id:string;broker:Broker}[]=[];
  let now = 0, arrivals = 0, successes = 0, failures = 0;
  let lastResult: Result | undefined;
  const reasons = new Map<string,number>();
  const activity:{ms:number;node:string;key:string;action:string;parent?:string;attempt?:number}[]=[];
  function log(node:string,key:string,action:string,attempt?:number,parent?:string){
    if(!challenge.followups) return;
    activity.push({ms:now,node,key,action,attempt,parent});
    if(activity.length>500) activity.shift();
  }
  const latency = new Map<number,number>();
  let slowSuccesses=0;
  const events = new Map<number, { target: Runtime; job: Job }[]>();

  function finish(job: Job, result: Result) {
    if (job.trace) {
      job.trace.result = result;
      job.trace.elapsedMs = now-job.arrival;
      const steps=job.trace.steps;
      const failure=result.ok ? undefined : result.reason;
      const routes=steps.filter(h=>h.action==="route").reverse();
      const last=steps.at(-1)!;
      if(failure) {
        // An operation can fail before storage replies, or the app can
        // interpret a completed lookup as a domain error (e.g. missing key).
        if(job.syncFailure) {
          record(job,job.app!,"coordination-failed",undefined,failure);
        } else if(last.from && last.action!=="route" && last.action!=="reply") {
          record(job,last.node,"failure",undefined,failure);
          record(job,last.from,"error-return",last.node,failure);
        } else if(last.action==="reply" && !job.syncFailure) {
          last.failure=failure;
          last.action="error-return";
        } else {
          record(job,last.node,"failure",undefined,failure);
        }
        if(job.app && steps.at(-1)!.node!==job.app)
          record(job,job.app,"coordination-failed",undefined,failure);
      }
      for(const hop of routes)
        record(job,hop.from!,failure?"error-return":"response",hop.node,failure);
      record(job,steps[0].node,failure?"client-error":"success",undefined,failure);
    }
    lastResult = result;
    options.onFinish?.(job.request,result,job.arrival,now);
    if (!result.ok) {
      log(job.app??"input",job.request.key,result.reason);
      failures++;
      reasons.set(result.reason,(reasons.get(result.reason) ?? 0)+1);
      return;
    }
    successes++;
    const elapsed = now-job.arrival;
    options.onSuccess?.(elapsed);
    if(elapsed>challenge.goals.p95Ms) slowSuccesses++;
    latency.set(elapsed,(latency.get(elapsed) ?? 0)+1);
  }

  function reject(n: Runtime, job: Job, reason: string): void {
    n.metrics.rejected++;
    if(job.task){
      const owner=node(job.task.queue);
      owner.broker!.finish(job.task,n.id,now,owner.config,true,receiver);
      return;
    }
    const failure=n.id+"/"+reason;
    // Peer maintenance is best effort. Preserve the first failure and keep
    // processing independent replicas so a failed one cannot block its peers.
    if (job.call?.via && job.workflow && job.app && nodes.get(job.app)?.online && job.trace) {
      record(job,n.id,"failure",undefined,failure);
      if(n.id!==job.call.via) record(job,job.call.via,"error-return",n.id,failure);
      job.syncFailure ??= failure;
      return resume(job);
    }
    finish(job,{ok:false,reason:failure});
  }

  function enqueue(n: Runtime, job: Job) {
    n.metrics.received++;
    if (!n.online) return reject(n,job,"offline");
    const available = Math.floor((n.credit+n.config.capacity)/1000);
    if (n.kind !== "traffic" && n.queue.length >= available+n.config.queueLimit)
      return reject(n,job,"overflow");
    if(options.queueTimeoutMs !== undefined) job.enqueuedAt = now;
    n.queue.push(job);
  }

  function resume(job: Job, value?: string): void {
    const app = nodes.get(job.app!);
    if (!app) return finish(job,{ok:false,reason:job.app+"/removed"});
    if (!app.online) return reject(app,job,"offline");
    const step = job.workflow!.next(value);
    if (step.done) {
      if (job.pendingRelays) {
        job.relayResult = job.syncFailure ? {ok:false,reason:job.syncFailure} : step.value;
        return;
      }
      return finish(job,job.syncFailure ? {ok:false,reason:job.syncFailure} : step.value);
    }
    job.call = step.value;
    job.call.origin=job.origin ?? (job.trace?"You":"Traffic");
    const owner=step.value.via ? node(step.value.via) : app;
    if(owner!==app && job.trace) record(job,owner.id,"coordinate");
    if(!owner.online) return reject(owner,job,"offline");
    const id = owner.targets.find(id => node(id).kind === step.value.target);
    if (!id) return reject(app,job,"missing-"+step.value.target);
    const target=step.value.target==="database"?groups.route(id,step.value.key,step.value.action==="get"):id;
    forward(owner,target,job);
  }

  function settleRelay(job: Job, ok: boolean, worker: string, queue: string) {
    const remaining=(job.pendingRelays ?? 0)-1;
    job.pendingRelays=remaining;
    if (remaining>0) return;
    if (ok) record(job,worker,"processed",queue);
    else record(job,worker,"failure",queue,"relay-dead-letter");
    finish(job, job.relayResult ?? {ok:true,value:"sent"});
  }

  function complete(n: Runtime, job: Job) {
    n.inFlight--;
    if (!n.online) return reject(n,job,"offline");
    n.call = job.call;
    n.now = now;
    const decision = registry[n.kind].process(n);
    // Queued background requests may also finish during a manual trace.
    history?.delete(n.id);
    if ("error" in decision) return reject(n,job,decision.error);
    if("consume" in decision){
      const task=job.task!;
      const owner=node(task.queue);
      const delivered=owner.broker!.finish(task,n.id,now,owner.config,false,receiver);
      if(challenge.followups){
        log(n.id,task.request.key,delivered?"finished":"failed",task.attempts);
        const source=nodes.get(task.source??"");
        if(delivered && source?.kind==="traffic"){
          for(const request of challenge.followups(task.request)){
            arrivals++;
            enqueue(source,{request,source:source.id,arrival:now});
          }
        }
      }
      n.metrics.finished++;
      return;
    }
    if("enqueue" in decision){
      if(n.broker!.outstanding>=n.config.entries!) return reject(n,job,"buffer-full");
      const task:Task={request:job.request,arrival:job.arrival,accepted:now,attempts:0,
        source:job.source,gate:job.gate,queue:n.id,manual:!!job.trace,applied:false};
      if (job.trace && job.request.awaitWork) {
        job.pendingRelays=(job.pendingRelays??0)+1;
        task.onFinish=(ok,worker,queue)=>settleRelay(job,ok,worker,queue);
      }
      n.broker!.accept(task);
      n.metrics.finished++;
      log(n.id,job.request.key,"queued",undefined,job.request.parent);
      record(job,n.id,"accepted");
      record(job,job.app!,"reply",n.id);
      return resume(job,job.request.key);
    }
    if(n.kind==="database" && job.call){
      if(job.call.action!=="get")groups.publish(n,job.call.key,now);
      job.origin=n.store.get(job.call.key)?.origin;
      if(job.call.action!=="get" && (job.trace || n.store.size===1 || job.call.action==="delete"))
        targetsBySource.clear();
    }
    n.metrics.finished++;
    if ("route" in decision) return forward(n,decision.route,job);
    if ("startWorkflow" in decision) {
      job.app = n.id;
      job.workflow = challenge.workflow(job.request,kind => n.targets.some(id=>node(id).kind===kind),
        (dependency,shared)=>owners(n,dependency,shared),()=>now);
      return resume(job);
    }
    if(job.call?.action==="schedule") job.gate={id:n.id,group:job.call.key};
    if(job.call?.action==="claim" && decision.reply===undefined) log(n.id,job.request.key,"skipped",undefined,job.request.parent);
    if(decision.check) checks?.record({...decision.check,node:n.id,app:job.app!});
    if (job.trace) {
      const action = job.call!.action;
      const outcome = decision.check ? decision.check.allowed?"allowed":"limited"
        : action==="get" ? decision.reply===undefined?"miss":"hit"
        : action==="delete" ? decision.reply===undefined?"absent":n.kind==="cache"?"invalidated":"deleted"
        : "stored";
      record(job,n.id,outcome);
      record(job,job.call!.via ?? job.app!,"reply",n.id);
    }
    resume(job,decision.reply);
  }

  // A fixed 1 ms virtual clock. Only the fractional service budget carries over.
  // Complete all due operations before dispatch so node order cannot add a tick.
  function pull(worker:Runtime,slots:number){
    let skipped=0;
    while(worker.queue.length<slots+worker.config.queueLimit && skipped<worker.inputs.length){
      const owner=node(worker.inputs[worker.cursor++%worker.inputs.length]);
      if(!owner.online || !owner.broker?.depth){skipped++;continue}
      // Scheduled work stays with the broker until a worker can start it.
      if(challenge.available.includes("scheduler") && !owner.broker.selectReady(({gate})=>{
        if(!gate) return true;
        const policy=nodes.get(gate.id);
        if(!policy?.online || !policy.starts || worker.queue.length>=slots) return false;
        return now-(policy.starts.get(gate.group)??-Infinity)>=policy.config.gapMs!;
      })){skipped++;continue}
      skipped=0;
      const task=owner.broker!.takeManual(now,worker.id) ?? owner.broker!.take(now,worker.id);
      if (!task) { skipped++; continue; }
      if(task.gate) node(task.gate.id).starts!.set(task.gate.group,now);
      const key=JSON.stringify([owner.id,worker.id]);
      paths.set(key,(paths.get(key)??0)+1);
      worker.metrics.received++;
      worker.queue.push({task,request:task.request,arrival:task.arrival,
        call:{target:"worker",action:"consume",key:task.request.key}});
    }
  }
  function tick(generate: boolean) {
    const fault=schedule?.outage;
    if(fault && now===fault.start){
      const target=[...nodes.values()].find(n=>n.kind===fault.kind && n.online && n.inputs.length);
      if(target){
        outageTarget=target.id;
        target.forcedDown=true;
        changeHealth(target,false);
      }
    }
    if(fault && now===fault.end && outageTarget && nodes.has(outageTarget)){
      const target=node(outageTarget);
      target.forcedDown=false;
      changeHealth(target,target.enabled);
    }
    for (const n of nodes.values()) {
      if (!n.online) continue;

      n.credit += effectiveRate(n);
      const slots = Math.floor(n.credit/1000);
      n.credit %= 1000;
      n.serviceSlots += slots;
      if (generate && n.kind === "traffic" && (!schedule || now<schedule.stopMs) && (schedule?.emit?.(now)??true)) {
        for (let i=0;i<slots;i++) {
          if(schedule?.once && n.sequences.has(profile)) break;
          const sequence=n.sequences.get(profile) ?? 0;
          n.sequences.set(profile,sequence+1);
          const generateRequest=activeLoad?.generate??challenge.generate;
          const request=generateRequest(sequence,n.id,trafficKeys(n.id));
          if (!challenge.requestTypes.includes(request.type)) throw new Error("Unknown request type");
          arrivals++;
          enqueue(n,{arrival:now,request,source:n.id});
        }
      }
      if(n.kind==="worker") pull(n,slots);
      if(options.queueTimeoutMs !== undefined){
        let expired = 0;
        while(expired < n.queue.length && now-(n.queue[expired].enqueuedAt ?? now)>=options.queueTimeoutMs) expired++;
        if(expired) for(const job of n.queue.splice(0,expired)) reject(n,job,"timeout");
      }
      const applied=n.kind==="database"?groups.apply(n,now+1,slots):0;
      if(applied){
        history?.delete(n.id);
        n.metrics.started+=applied;
        n.metrics.finished+=applied;
        n.metrics.received+=applied;
      }
      const batch = n.queue.splice(0,slots-applied);
      n.metrics.started += batch.length;
      n.inFlight += batch.length;
      if (batch.length) {
        for (const job of batch) {
          const call=job.call;
          const record=call?.action==="get"?n.store.get(call.key):undefined;
          const bytes=call?.bytes??(record && record.expires>now?record.bytes:0)??0;
          const transfer=n.storage?Math.ceil(bytes*1000/(1048576*n.storage.transferMiBps)):0;
          const due=now+n.config.delayMs+transfer;
          const list=events.get(due)??[];
          if(job.task) log(n.id,job.request.key,"started",job.task.attempts);
          list.push({target:n,job});
          events.set(due,list);
        }
      }
      // A manual request waits for the next source emission slot.
      while (n.kind !== "traffic" && n.queue.length > n.config.queueLimit) reject(n,n.queue.pop()!,"overflow");
      n.metrics.peakQueue = Math.max(n.metrics.peakQueue,n.queue.length);
    }
    if(generate&&activeLoad?.factor)loadMs++;
    now++;
    if(challenge.available.includes("queue")) for(const n of nodes.values()) n.broker?.wake(now);
    for (const {target,job} of events.get(now) ?? []) complete(target,job);
    events.delete(now);
    if(schedule && now%100===0 && now<=schedule.endMs){
      let ready=0;
      for(const n of nodes.values()) if(n.broker) ready+=n.broker.depth;
      historyPoints.push({ms:now,ready,arrivals});
    }
  }

  function snapshot() {
    let count = 0, p95Ms: number | null = null;
    for (const [ms,total] of [...latency].sort(([a],[b])=>a-b)) {
      count += total;
      if (count >= Math.ceil(successes*0.95)) { p95Ms = ms; break; }
    }
    const metrics = Object.fromEntries([...nodes.values()].map(n => {
      const slots = n.serviceSlots;
      const nextSlots = Math.floor((n.credit+n.config.capacity)/1000);
      const backlog = Math.max(0,n.queue.length-nextSlots)+(n.broker?.depth??0);
      const storage=n.storage && {...n.storage,bytes:usedBytes({...n,now}),kind:n.kind};
      return [n.id,{...n.metrics,group:groups.status(n,now),storage, online:n.online, backlog, queued:n.queue.length, inFlight:n.inFlight,
        broker:n.broker?.snapshot(now),forcedDown:n.forcedDown,
        quota:n.quota && {allowed:n.quota.allowed,denied:n.quota.denied,last:n.quota.last},
        capacity:effectiveRate(n),
        utilization: slots ? n.metrics.started/slots : 0}];
    }));
    return {
      activity:activity.slice(),loadMs,elapsedMs: now, arrivals, successes, failures, slowSuccesses, pending: arrivals-successes-failures,
      receiverKey:receiver?.policy,outageTarget,historyPoints:historyPoints.slice(),checks:checks?.snapshot(),
      retired:retired.map(({id,broker})=>({id,...broker.snapshot(now)})),
      reasons: Object.fromEntries(reasons), p95Ms, lastResult, paths: Object.fromEntries(paths),
      throughput: now ? successes*1000/now : 0, metrics,
    };
  }
  return {
    snapshot,
    setReceiverKey(policy:ReceiverKey){
      if(now || arrivals) return;
      receiver=new Receiver();
      receiver.policy=policy;
    },
    setWorkload(index:number,override?:NonNullable<Challenge["workloads"]>[number]) {
      const load=index===0?undefined:override??challenge.workloads?.[index-1];
      const next = index===0 ? challenge.generate : load?.generate;
      if(!next) throw new Error("Unknown workload");
      if(!now && !arrivals && load?.receiverKey){
        receiver=new Receiver();
        receiver.policy=load.receiverKey;
      }
      profile=index;
      activeLoad=load;
      loadMs=0;
      schedule=index===0?challenge.schedule:load?.schedule;
    },
    copies,
    trafficKeys,
    contents(id:string,frame?:StorageFrame) {
      const time=frame?.time ?? now;
      const store=frame ? frame.stores.get(id) : node(id).store;
      const rows:{key:string;value:string;origin:Origin;remainingMs:number|null}[]=[];
      if(store) for(const [key,item] of store){
        if(item.expires>time) rows.push({key,value:item.value,origin:item.origin,
          remainingMs:Number.isFinite(item.expires)?item.expires-time:null});
      }
      return rows;
    },
    inspect(key: string) { return copies(key).filter(r=>r.value!==undefined); },
    // Run one request against the current queues without generating background traffic.
    send(source: string, request: Request): Trace {
      const origin=node(source);
      if(origin.kind!=="traffic" || !challenge.requestTypes.includes(request.type))
        throw new Error("Invalid request or source");
      const trace:Trace={steps:[],elapsedMs:0};
      const job:Job={request,arrival:now,trace,source};
      record(job,source,request.type);
      arrivals++;
      enqueue(origin,job);
      for(let i=0;!trace.result && i<10000;i++) tick(false);
      if (!trace.result && job.pendingRelays) {
        for (let i=0; job.pendingRelays && i<2000; i++) tick(false);
      }
      if (!trace.result) {
        for(const n of nodes.values()) n.queue=n.queue.filter(item=>item!==job);
        for(const list of events.values()) {
          const index=list.findIndex(e=>e.job===job);
          if(index>=0) list.splice(index,1)[0].target.inFlight--;
        }
        finish(job, job.relayResult ?? {ok:false,reason:"timeout"});
      }
      history=undefined;
      return trace;
    },
    advance(ms: number, generate = true) {
      if (!Number.isSafeInteger(ms) || ms<0) throw new Error("Expected whole milliseconds");
      const end=now+ms;
      while(now<end && (generate || groups.changes.size>0 || arrivals>successes+failures || challenge.available.includes("queue"))) tick(generate);
      // Skip idle milliseconds when a learner fast-forwards to cache expiry.
      if(now<end) {
        for(const n of nodes.values()) if(n.online){
          const credit=n.credit+(end-now)*n.config.capacity;
          n.serviceSlots+=Math.floor(credit/1000);
          n.credit=credit%1000;
        }
        now=end;
      }
      return snapshot();
    },
    edit(graph: Pick<Graph,"nodes"|"edges">) {
      // Validate the complete proposal before touching any live state.
      const next = buildGraph({...graph,databasePairs:challenge.databasePairs, available:challenge.available},registry);
      targetsBySource.clear();
      for (const [id,n] of nodes) {
        if (next.has(id) && next.get(id)!.kind !== n.kind)
          throw new Error("Use a fresh ID for a different component");
      }
      groups.migrate(next,arrivals>successes+failures);
      for (const [id,n] of nodes) {
        if (next.has(id)) continue;
        this.setOnline(id,false);
        if(n.broker){
          n.broker.retire(now);
          retired.push({id,broker:n.broker});
        }
        nodes.delete(id);
        for (const other of nodes.values()) {
          other.queue = other.queue.filter(job=>{
            if(job.task?.queue===id) return false;
            if (job.app !== id) return true;
            reject(n,job,"removed");
            return false;
          });
        }
        for (const [due,list] of events) {
          events.set(due,list.filter(({target,job})=>{
            if(job.task?.queue===id){target.inFlight--;return false}
            if (job.app !== id) return true;
            target.inFlight--;
            reject(n,job,"removed");
            return false;
          }));
        }
      }
      for (const [id,fresh] of next) {
        const n = nodes.get(id) ?? fresh;
        n.healthy = target => node(target).online;
        n.outstanding = target => node(target).queue.length + node(target).inFlight;
        n.pair=fresh.pair;
        n.targets = fresh.targets;
        n.inputs = fresh.inputs;
        n.config = fresh.config;
        n.storage=challenge.storage?.[n.kind];
        while (n.store.size > (n.config.entries ?? Infinity)) {
          n.store.delete(n.store.keys().next().value!);
          n.metrics.evictions++;
        }
        nodes.set(id,n);
      }
      groups.index();
      history=undefined;
      return snapshot();
    },
    setOnline(id: string, online: boolean) {
      const n = node(id);
      n.enabled=online;
      changeHealth(n,online && !n.forcedDown);
    },
  };
  function changeHealth(n:Runtime,online:boolean){
      n.online = online;
      if (online) return;
      for (const job of n.queue.splice(0)) reject(n,job,"offline");
      for (const [due,list] of events) {
        events.set(due,list.filter(event=>{
          if (event.target !== n) return true;
          n.inFlight--;
          reject(n,event.job,"offline");
          return false;
        }));
      }
      if (n.kind === "cache") n.store.clear();
  }
}
