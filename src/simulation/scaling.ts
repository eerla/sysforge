import { createSimulation } from "./engine.ts";
import { components } from "./components.ts";
import type { Challenge, Instance, Component } from "./types.ts";

export type Server = {id:string; cores:number; online:boolean; connected:boolean; delayMs?:number};
export type Design = {servers:Server[]; lb?:{online:boolean; capacity:number}};
export const capacity = (server:Server)=>server.cores*250;
export const cost = (d:Design)=>d.servers.reduce((n,s)=>n+s.cores*20,d.lb?20:0);
export function preset(count=1, cores=2):Design {
  return {
    servers:Array.from({length:count},(_,i)=>({id:"S"+(i+1),cores,online:true,connected:true})),
    lb:count>1?{online:true,capacity:8000}:undefined,
  };
}
export function routed(d:Design,s:Server){
  return d.lb?s.connected:s.id===d.servers[0].id;
}
function graph(d:Design,rate:number){
  const nodes:Instance[]=[{id:"users",type:"traffic",config:{capacity:rate,delayMs:1}}];
  const edges:[string,string][]=[["users",d.lb?"lb":d.servers[0].id]];
  if(d.lb) nodes.push({id:"lb",type:"balancer",config:{capacity:d.lb.capacity,delayMs:1,queueLimit:500}});
  for(const server of d.servers){
    nodes.push({id:server.id,type:"app",config:{capacity:capacity(server),delayMs:server.delayMs??4,queueLimit:3000}});
    if(d.lb && server.connected) edges.push(["lb",server.id]);
  }
  return {nodes,edges};
}
export function simulation(design:Design, rate:number, onSuccess?:(ms:number)=>void, route?:Component["process"]){
  const challenge:Challenge={
    id:"scaling",name:"Scaling",difficulty:"Beginner",description:"Stateless requests",
    available:["traffic","balancer","app"],...graph(design,rate),
    requestTypes:["get"], generate:()=>({type:"get",key:"/"}),
    workflow:function*(){ yield* []; return {ok:true}; },
    goals:{durationMs:10000,successFraction:0.999,p95Ms:100},
  };
  const registry=route?{...components,balancer:{...components.balancer,process:route}}:components;
  const sim=createSimulation(challenge,registry,{queueTimeoutMs:4000,onSuccess});
  function health(d:Design){
    if(d.lb) sim.setOnline("lb",d.lb.online);
    for(const server of d.servers) sim.setOnline(server.id,server.online);
  }
  health(design);
  return {advance:sim.advance,snapshot:sim.snapshot,edit(d:Design,r:number){
    sim.edit(graph(d,r));
    health(d);
  }};
}

// Keep a second of completions, including requests admitted before an edit.
export function live(design:Design,rate:number,route?:Component["process"]){
  let times:number[]=[];
  const sim=simulation(design,rate,ms=>times.push(ms),route);
  let previous=sim.snapshot();
  const samples:{latency:number[]; failed:number; starts:Record<string,number>; slots:Record<string,number>}[]=[];
  function tick(){
    const next=sim.advance(250);
    const starts:Record<string,number>={},slots:Record<string,number>={};
    for(const [id,m] of Object.entries(next.metrics)){
      starts[id]=m.started-(previous.metrics[id]?.started??0);
      slots[id]=m.capacity/4;
    }
    samples.push({latency:times,failed:next.failures-previous.failures,starts,slots});
    if(samples.length>4) samples.shift();
    times=[];
    previous=next;
    return view();
  }
  function view(){
    const latency=samples.flatMap(s=>s.latency).sort((a,b)=>a-b);
    const failed=samples.reduce((n,s)=>n+s.failed,0);
    const {metrics}=sim.snapshot();
    const utilization:Record<string,number>={};
    for(const id of Object.keys(metrics)){
      const total=samples.reduce((n,s)=>n+(s.slots[id]??0),0);
      utilization[id]=total?Math.min(100,Math.round(100*samples.reduce((n,s)=>n+(s.starts[id]??0),0)/total)):0;
    }
    return {metrics,utilization,waiting:Object.values(metrics).reduce((n,m)=>n+m.backlog,0),
      p95:latency[Math.ceil(latency.length*.95)-1],completed:latency.length,failed};
  }
  return {tick,view,edit:sim.edit};
}

export type Test="steady"|"spike"|"outage"|"budget";
export function measure(d:Design,test:Test){
  const largest=d.servers.filter(s=>routed(d,s)&&s.online).sort((a,b)=>b.cores-a.cores)[0];
  const design=test==="outage"?{...d,servers:d.servers.map(s=>s===largest?{...s,online:false}:s)}:d;
  const sim=simulation(design,test==="spike"?4000:2000);
  if(test==="spike"){
    sim.advance(2000);
    sim.edit(design,2000);
  }
  sim.advance(10000);
  // Allow final requests the normal pipeline transit time.
  const result=sim.advance(10,false);
  const waiting=Object.values(result.metrics).reduce((n,m)=>n+m.backlog,0);
  const missed=result.arrivals-result.successes;
  const pass=test==="spike"? !waiting && !missed :
    result.successes>=result.arrivals*.999 && result.p95Ms!==null && result.p95Ms<=100 && (test!=="budget"||cost(d)<=180);
  return {pass,missed,waiting,p95:result.successes?result.p95Ms:null,
    throughput:Math.round(result.successes/(test==="spike"?12:10)),cost:cost(d)};
}
