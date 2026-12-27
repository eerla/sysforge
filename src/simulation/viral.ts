import {createSimulation} from "./engine.ts";
import {components} from "./components.ts";
import {customLoad,type Adapter} from "./workload.ts";
import {budgetStatus,provisionedUnits} from "./costs.ts";
import type {Challenge} from "./types";

export const viralLimit=5;
const links=Object.fromEntries(["summer",...Array.from({length:99},(_,i)=>"event"+i)].map(k=>[k,"/shows/"+k]));
const keys=Object.keys(links);

export function startViral(design:Challenge,adapter:Adapter){
  if(design.nodes.filter(n=>n.type==="traffic").length!==1)throw Error("Use one traffic generator.");
  const peers=new Set(design.nodes.map(n=>n.pair?.peer));
  const nodes=design.nodes.map(n=>({...n,userKeys:undefined,
    seed:n.type==="database"&&!peers.has(n.id)?{...links}:undefined,
    config:n.type==="traffic"?{...n.config,capacity:500}:n.config}));
  const mix=customLoad({pattern:"steady",hot:"summer",reads:95},adapter);
  const workload={...mix,factor:(ms:number)=>ms>=10000&&ms<20000?6:1,
    generate:(i:number,source:string)=>mix.generate(i,source,keys)};
  const sim=createSimulation({...design,nodes,workloads:[workload]},components);
  sim.setWorkload(1);
  const cost=provisionedUnits(nodes,components);
  const budget=budgetStatus(cost,viralLimit)!;
  const samples:{arrivals:number;completed:number;pending:number;failed:number}[]=[];
  let prev=sim.snapshot();
  const peakIn:Record<string,number>={};
  return ()=>{
    if(samples.length===30)throw Error("Test finished");
    const m=sim.advance(1000);
    samples.push({arrivals:m.arrivals-prev.arrivals,completed:m.successes-prev.successes,
      pending:m.pending,failed:m.failures-prev.failures});
    const moving=Object.keys(m.paths).filter(k=>m.paths[k]>(prev.paths[k]??0));
    for(const n of nodes){
      peakIn[n.id]=Math.max(peakIn[n.id]??0,m.metrics[n.id].received-prev.metrics[n.id].received);
    }
    prev=m;
    const success=m.successes/Math.max(1,m.arrivals);
    const reliable=success>=design.goals.successFraction;
    const fast=m.p95Ms!==null&&m.p95Ms<=design.goals.p95Ms;
    const done=samples.length===30;
    const busiest=nodes.filter(n=>n.type!=="traffic").sort((a,b)=>m.metrics[b.id].peakQueue-m.metrics[a.id].peakQueue)[0];
    const queue=busiest?m.metrics[busiest.id].peakQueue:0;
    return {stats:m,moving,peakIn:{...peakIn},samples:[...samples],done,success,reliable,fast,p95:m.p95Ms,budget,cost,
      failed:m.failures,pending:m.pending,arrivals:m.arrivals,queue,node:busiest?.id,
      met:done&&m.arrivals===40000&&reliable&&fast&&budget.within};
  };
}
export type ViralResult=ReturnType<ReturnType<typeof startViral>>;
