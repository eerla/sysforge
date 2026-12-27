import {budgetStatus,provisionedUnits} from "./costs.ts";
export {provisionedUnits} from "./costs.ts";
import type { Challenge, Instance, Registry } from "./types";
import type { createSimulation } from "./engine";

type Engine = ReturnType<typeof createSimulation>;
export const incidents = {
  app: {name:"Server outage", effect:"Offline for 5 s. A balancer immediately skips offline servers.",
    hint:"Try routing through a balancer with a second server connected to the same database."},
  cache: {name:"Cache restart", effect:"Offline for 5 s. All keys are lost. Requests that need this cache fail until it returns.",
    hint:"Compare misses after restart. Try a second app with an independent cache to limit the impact."},
  database: {name:"Database slowdown", effect:"Service capacity drops to 20% for 5 s. Waiting requests stay queued.",
    hint:"Try caching repeated reads or increasing database capacity. Check whether writes still queue."},
};
export type Incident = keyof typeof incidents;
export type Sample = {
  second:number; successes:number; failures:number; slow:number; pending:number;
  queue:number; misses:number; received:number;
};

// Preserve intentional inputs, including deletions. Generated IDs restart at zero.
export function trialNodes(nodes:Instance[],live:Engine):Instance[] {
  return nodes.map(n=>{
    if(n.type!=="database") return {...n,seed:undefined};
    const rows=live.contents(n.id).filter(row=>row.origin!=="Traffic");
    return {...n,seed:Object.fromEntries(rows.map(r=>[r.key,r.value])),
      userKeys:rows.filter(r=>r.origin==="You").map(r=>r.key)};
  });
}

export function startIncident(create:typeof createSimulation,challenge:Challenge,registry:Registry,
  profile:number,target:string,limit?:number){
  const instance=challenge.nodes.find(n=>n.id===target);
  if(!instance || !Object.hasOwn(incidents,instance.type)) throw Error("Choose an incident target.");
  const kind=instance.type as Incident;
  const capacity=instance.config?.capacity??registry[kind].defaults.capacity;
  const reduced=Math.floor(capacity/5);
  const engine=create(challenge,registry);
  engine.setWorkload(profile);
  const samples:Sample[]=[];
  let last=engine.snapshot();
  const goals=challenge.goals;
  if(goals.durationMs!==30000) throw Error("This incident schedule requires a 30-second target.");
  const cost=provisionedUnits(challenge.nodes,registry);
  const budget=budgetStatus(cost,limit);
  const workload=challenge.workloads?.[profile-1]?.name??"Default load";
  function toggle(active:boolean){
    if(kind!=="database") engine.setOnline(target,!active);
    else engine.edit({edges:challenge.edges,nodes:challenge.nodes.map(n=>
      n.id!==target || !active?n:{...n,config:{...n.config,capacity:reduced}})});
  }
  function step(){
    if(last.elapsedMs>=goals.durationMs) throw Error("Trial finished");
    if(last.elapsedMs===10000) toggle(true);
    if(last.elapsedMs===15000) toggle(false);
    const current=engine.advance(1000);
    const m=current.metrics[target], prior=last.metrics[target];
    samples.push({second:current.elapsedMs/1000,successes:current.successes-last.successes,
      failures:current.failures-last.failures,slow:current.slowSuccesses-last.slowSuccesses,
      pending:current.pending,queue:m.queued,misses:m.misses-prior.misses,received:m.received-prior.received});
    last=current;
    const fraction=current.arrivals?current.successes/current.arrivals:0;
    const done=current.elapsedMs===goals.durationMs;
    const exercised=samples.some(s=>s.second<=10 && s.received>0);
    const performanceMet=done && exercised && fraction>=goals.successFraction && current.p95Ms!==null && current.p95Ms<=goals.p95Ms;
    const met=performanceMet&&(budget?.within??true);
    return {samples:[...samples],current,done,exercised,met,performanceMet,budget,workload,fraction,kind,target,cost,capacity,reduced,profile,goals};
  }
  return step;
}
export type Report=ReturnType<ReturnType<typeof startIncident>>;
