import {provisionedUnits} from "./costs.ts";
import type {Challenge,Instance,Kind} from "./types";
import {components} from "./components.ts";
import {createSimulation} from "./engine.ts";
import {summarize} from "./crawler.ts";

export type Layout=Pick<Challenge,"nodes"|"edges">&{offline:string[]};

export function estimate(daily:number,reads:number,peak:number,capacity:number,target:number){
  if(![daily,reads,peak,capacity,target].every(Number.isFinite) || daily<=0 || reads<0 || peak<1 || capacity<=0 || target<1 || target>100) return;
  const writes=daily/86400;
  const average=writes*(1+reads);
  const demand=average*peak;
  const effective=capacity*target/100;
  return {writes,reads:writes*reads,average,demand,effective,servers:Math.ceil(demand/effective)};
}

export function cleanLayout(layout:Layout):Layout{
  return {
    nodes:layout.nodes.map(({id,type,config,pair})=>({id,type,...(pair?{pair}:{}),config:{...config}})),
    edges:layout.edges.map(([a,b])=>[a,b]),offline:[...layout.offline]
  };
}
export function capacityOf(n:Instance){
  return n.config?.capacity??components[n.type].defaults.capacity;
}
export function reachableApps({nodes,edges,offline}:Layout){
  const live=nodes.filter(n=>!offline.includes(n.id));
  const reached=new Set(live.filter(n=>n.type==="traffic").map(n=>n.id));
  for(const id of reached) for(const [from,to] of edges)
    if(from===id&&live.some(n=>n.id===to)) reached.add(to);
  return live.filter(n=>n.type==="app"&&reached.has(n.id));
}

export function demandOf(l:Layout){
  return l.nodes.filter(n=>n.type==="traffic").map(capacityOf);
}

export function benchmark(challenge:Challenge,profile:number,layout:Layout,rates:number[]){
  const graph=cleanLayout(layout);
  if(!rates.length || demandOf(graph).length!==rates.length) throw Error("Use the same number of traffic generators in both designs.");
  let source=0;
  for(const n of graph.nodes){
    if(n.type==="traffic"){
      n.config!.capacity=rates[source++];
      if(graph.offline.includes(n.id)) throw Error("Bring traffic generators online for a fair comparison.");
    }
  }
  if(!rates.some(r=>r>0)) throw Error("Set a positive rate on the baseline generator.");
  const sim=createSimulation({...challenge,...graph},components);
  sim.setWorkload(profile);
  for(const id of graph.offline) sim.setOnline(id,false);
  const schedule=profile===0?challenge.schedule:challenge.workloads?.[profile-1]?.schedule;
  const duration=schedule?.endMs??5000;
  const stats=sim.advance(duration);
  const metrics=Object.values(stats.metrics);
  const sum=(kind:Kind,get:(m:typeof metrics[number])=>number)=>graph.nodes.filter(n=>n.type===kind)
    .reduce((a,n)=>a+get(stats.metrics[n.id]),0);
  const limited=stats.reasons["rate-limited"]??0;
  const values:Record<string,number|null>={
    "Components":graph.nodes.length,
    "Submitted":stats.arrivals,
    "Successful / s":stats.throughput,
    "Successful (%)":stats.arrivals?100*stats.successes/stats.arrivals:null,
    "p95 (ms)":stats.p95Ms,
    "Service failures":stats.failures-limited,
    "Pending":stats.pending,
    "Max node queue":Math.max(0,...metrics.map(m=>m.peakQueue)),
  };
  if(challenge.costs)values["Cost (units)"]=provisionedUnits(graph.nodes,components);
  if(challenge.available.includes("database")) values["Database operations"]=sum("database",m=>m.started);
  if(challenge.available.includes("cache")){
    const hits=sum("cache",m=>m.hits), misses=sum("cache",m=>m.misses);
    values["Cache hits"]=hits;
    values["Hit rate (%)"]=hits+misses?hits*100/(hits+misses):null;
  }
  if(stats.checks){
    values["Intentional 429s"]=limited;
    values["Peak approvals / client / s"]=Math.max(0,...stats.checks.clients.map(c=>c.peak));
  }
  if(challenge.available.includes("queue")){
    values["Jobs finished"]=sum("queue",m=>m.broker!.delivered);
    values["Ready queue peak"]=Math.max(0,...metrics.map(m=>m.broker?.peak??0));
    values["Retries"]=sum("queue",m=>m.broker!.retries);
    values["Dead letters"]=sum("queue",m=>m.broker!.dead);
    values["Jobs outstanding"]=sum("queue",m=>m.broker!.active+m.broker!.waiting+m.broker!.queued);
  }
  if(challenge.followups){
    const summary=summarize(stats.activity);
    values["Unique pages"]=summary.visited.size;
    values["Repeat fetches"]=summary.repeated;
    values["Host gap violations"]=summary.rushed;
  }
  if(challenge.storage) values["Stored bytes"]=metrics.reduce((a,n)=>a+(n.storage?.bytes??0),0);
  return {values,duration};
}
