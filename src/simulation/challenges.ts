import type { Challenge } from "./types";
import { newsFeed } from "./newsFeed.ts";
import { fileStorage } from "./fileStorage.ts";
import { apiGateway } from "./apiGateway.ts";
import { searchAutocomplete } from "./searchAutocomplete.ts";

function linkTraffic(i:number,source:string,keys:readonly string[],interval:number){
  if(!keys.length || i%interval===0)
    return {type:"create",key:(interval===2?"mix-":"")+source+"-"+i,value:"/show/"+i};
  const read=i-1-Math.floor(i/interval);
  return {type:"redirect",key:keys[read%keys.length]};
}

export const urlShortener: Challenge = {
  id: "url-shortener",databasePairs:true,costs:true,
  name: "Design a URL shortener",
  description: "After warm-up, 95% of requests open links and 5% create them. Reads rotate through your links first.",
  difficulty: "beginner",
  available: ["traffic","balancer","app","cache","database"],
  nodes: [
    { id:"fans", type:"traffic" },
    { id:"api", type:"app" },
    { id:"db", type:"database", seed:{gig7:"/summer-hall"} },
  ],
  edges: [["fans","api"],["api","db"]],
  requestTypes: ["create","redirect","update","invalidate","delete"],
  generate:(i,source,keys)=>linkTraffic(i,source,keys,20),
  workloads: [
    {
      name:"Mixed writes",
      description:"After warm-up, half create links and half open them. Reads rotate through your links first.",
      generate:(i,source,keys)=>linkTraffic(i,source,keys,2),
    },
    {
      name:"One-use tickets",
      description:"Issue 100 tickets, then open each once. A read can fail if its write is still queued or was dropped.",
      generate(i,source){
        const ticket=Math.floor(i/200)*100+i%100;
        const key="ticket-"+source+"-"+ticket;
        return i%200<100 ? {type:"create",key,value:"/seat/"+ticket} : {type:"redirect",key};
      },
    },
  ],
  *workflow(request,connected,peers) {
    const {key,value} = request;
    if (request.type === "create") {
      yield {target:"database",action:"insert",key,value};
      return {ok:true,value:key};
    }
    if (request.type === "update" || request.type === "delete" || request.type === "invalidate") {
      if (request.type === "update") {
        yield {target:"database",action:"update",key,value};
        // Both modes leave existing TTLs untouched. The TTL exercise advances time explicitly.
        if (request.strategy==="database" || request.strategy==="ttl") return {ok:true,value:key};
      } else if (request.type === "delete") {
        const old=yield {target:"database",action:"delete",key};
        if (old===undefined) return {ok:false,reason:"unknown-link"};
      }
      const owners=peers("cache","database");
      if (!owners.length && request.type==="invalidate") return {ok:false,reason:"missing-cache"};
      for (const via of owners) {
        const refresh=request.type==="update" && request.strategy==="refresh";
        yield {via,target:"cache",action:refresh?"put":"delete",key,value};
      }
      return {ok:true,value:key};
    }
    const cache = connected("cache");
    if (cache) {
      const hit = yield {target:"cache",action:"get",key};
      if (hit !== undefined) return {ok:true,value:hit};
    }
    const destination = yield {target:"database",action:"get",key};
    if (destination === undefined) return {ok:false,reason:"unknown-link"};
    if (cache) yield {target:"cache",action:"put",key,value:destination};
    return {ok:true,value:destination};
  },
  goals: {durationMs:30000,successFraction:0.999,p95Ms:200},
};

// The original reuse fixture. Acceptance ends at the inbox write.
export const notificationIntake: Challenge = {
  id:"notification-intake",name:"Notification intake",difficulty:"beginner",
  description:"Accept messages through a pool of healthy servers. Each accepted message needs a database write.",
  available:["traffic","balancer","app","database"],
  requestTypes:["publish"],
  nodes:[
    {id:"events",type:"traffic",config:{capacity:100}},
    {id:"router",type:"balancer"},
    {id:"one",type:"app",config:{capacity:50,queueLimit:5}},
    {id:"two",type:"app",config:{capacity:200}},
    {id:"idle",type:"app"},
    {id:"inbox",type:"database"},
  ],
  edges:[["events","router"],["router","one"],["router","two"],["one","inbox"],["two","inbox"]],
  generate:(i,source)=>({type:"publish",key:source+"-"+i,value:"Message "+(i+1)}),
  *workflow({key,value}) {
    yield {target:"database",action:"put",key,value};
    return {ok:true,value:"accepted"};
  },
  goals:{durationMs:1000,successFraction:0.95,p95Ms:100},
};

const schedule={stopMs:12000,endMs:14000};
const publish=(i:number,source:string)=>({type:"publish",key:source+"-"+(i+1),value:"Notification "+(i+1)});
export const notifications:Challenge={
  id:"notifications",name:"Notification system",difficulty:"beginner",
  description:"Sustain 1,000 messages/s. Compare acceptance at the queue with completion at a worker.",
  available:["traffic","balancer","app","queue","worker"],
  requestTypes:["publish"],
  nodes:[
    {id:"events",type:"traffic",config:{capacity:1000}},
    {id:"api",type:"app",config:{capacity:12000}},
    {id:"outbox",type:"queue"},
    {id:"sender",type:"worker"},
  ],
  edges:[["events","api"],["api","outbox"],["outbox","sender"]],
  schedule,generate:publish,
  workloads:[
    {name:"Traffic spike",description:"At 2–3 s, every source runs at 10× capacity. Absorb the burst and drain the backlog before the deadline.",
      generate:publish,schedule:{...schedule,rate:(kind,t)=>kind==="traffic" && t>=2000 && t<3000?10:1}},
    {name:"Slow workers",description:"Workers run at 25% capacity. Add or resize consumers until delivery keeps up.",
      generate:publish,schedule:{...schedule,rate:kind=>kind==="worker"?0.25:1}},
    {name:"Worker failure",receiverKey:"none",description:"The first connected worker stops at 3 s and returns at 5 s. Recover transient failures and isolate permanent ones.",
      schedule:{...schedule,outage:{kind:"worker",start:3000,end:5000}},
      generate(i,source){
        const n=i+1;
        return {...publish(i,source),fault:n%1000===0?"permanent":n%500===0?"lost-ack":n%100===0?"temporary":undefined};
      }},
    {name:"Lost confirmations",receiverKey:"none",schedule,
      description:"The worker stays online. For one notification in every 1,000 the recipient gets the message but the reply is lost.",
      generate(i,source){
        return {...publish(i,source),fault:(i+1)%1000===500?"lost-ack":undefined};
      }},
  ],
  *workflow({key,value}){
    yield {target:"queue",action:"enqueue",key,value};
    return {ok:true,value:"accepted"};
  },
  goals:{durationMs:14000,successFraction:1,p95Ms:100},
};

// Two 100 ms pulses straddle each odd second, with time to refill between pairs.
const pulses={
  stopMs:6000,endMs:6500,
  emit(ms:number){
    const t=ms%2000;
    return (t>=850 && t<950) || (t>=1050 && t<1150);
  },
};
export const policies=["fixed","token","sliding","sliding"] as const;
const checks=(index:number)=>()=>({type:"access",key:"Alice",strategy:policies[index]});
export const rateLimiter:Challenge={
  id:"rate-limiter",name:"Rate limiter",difficulty:"beginner",
  description:"A fixed window resets on the clock. Can one client squeeze two allowances into one second?",
  available:["traffic","balancer","app","limiter"],requestTypes:["access"],
  nodes:[{id:"clients",type:"traffic",config:{capacity:100}},{id:"api",type:"app"},{id:"quota",type:"limiter"}],
  edges:[["clients","api"],["api","quota"]],
  schedule:pulses,generate:checks(0),
  workloads:[
    {name:"Token bucket",description:"Each request spends one token. Tokens return gradually, up to the bucket size. Tune the burst without changing the refill rate.",schedule:pulses,generate:checks(1)},
    {name:"Sliding window",description:"Each check counts requests allowed during the preceding window. Watch when the earliest allowed request expires.",schedule:pulses,generate:checks(2)},
    {name:"Shared counter",description:"Two servers take turns serving Alice. Enforce one limit across both servers by wiring them to a single atomic counter.",schedule:pulses,generate:checks(3)},
  ],
  *workflow(request){
    const reply=yield {target:"limiter",action:"check",key:request.key,value:request.strategy??"fixed"};
    return reply==="allow"?{ok:true,value:"allowed"}:{ok:false,reason:"rate-limited"};
  },
  goals:{durationMs:pulses.endMs,successFraction:0.5,p95Ms:100},
};
export const distributedLimiter:Challenge={
  ...rateLimiter,id:"rate-limiter-distributed",
  nodes:[rateLimiter.nodes[0],{id:"router",type:"balancer"},{id:"east",type:"app"},{id:"west",type:"app"},
    {id:"counterA",type:"limiter"},{id:"counterB",type:"limiter"}],
  edges:[["clients","router"],["router","east"],["router","west"],["east","counterA"],["west","counterB"]],
};
export const chatApp: Challenge = {
  id: "chat-application",
  name: "Design a chat application",
  description: "Clients send messages through chat servers. The chat app stores each message and queues it for asynchronous delivery notifications. The inbox queue holds messages while recipients are offline.",
  difficulty: "intermediate",
  available: ["traffic", "app", "queue", "worker", "database"],
  nodes: [
    { id: "alice", type: "traffic" },
    { id: "bob", type: "traffic" },
    { id: "chat", type: "app", config: { capacity: 600, queueLimit: 10 } },
    { id: "inbox", type: "queue", config: { entries: 500 } },
    { id: "relay", type: "worker", config: { capacity: 400 } },
    { id: "store", type: "database", seed: { "bob": "Welcome, Bob" } },
  ],
  edges: [
    ["alice", "chat"],
    ["bob", "chat"],
    ["chat", "inbox"],
    ["inbox", "relay"],
    ["chat", "store"],
  ],
  requestTypes: ["send", "fetch"],
  generate: (i: number, source: string) => {
    const n = i + 1;
    if (source === "alice") return { type: "send", key: "bob", value: "alice→bob: message " + n };
    return { type: "fetch", key: "bob" };
  },
  *workflow(request) {
    const { type, key, value } = request;
    if (type === "send") {
      yield { target: "database", action: "put", key, value };
      yield { target: "queue", action: "enqueue", key, value };
      return { ok: true, value: "sent" };
    }
    if (type === "fetch") {
      const found = yield { target: "database", action: "get", key };
      if (found === undefined) return { ok: false, reason: "no-messages" };
      return { ok: true, value: found };
    }
    return { ok: false, reason: "unknown-request" };
  },
  goals: { durationMs: 12000, successFraction: 1, p95Ms: 300 },
};

export const challenges = new Map([urlShortener, notificationIntake, notifications, rateLimiter, chatApp, newsFeed, fileStorage, apiGateway, searchAutocomplete].map(c => [c.id, c]));
