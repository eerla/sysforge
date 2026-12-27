import {createSimulation} from "./engine.ts";
import {components} from "./components.ts";
import type {Challenge} from "./types.ts";

export const capacity=1000;
export const queueLimit=1000;
export type Mode="one"|"burst"|"steady";
export type Settings={rate:number;delay:number};

export function trafficRun(mode:Mode,settings:Settings){
  let config=settings;
  let batch:number[]=[];
  let first:number|undefined;
  let latest:number|undefined;
  let sum=0;
  const history:{second:number;incoming:number;throughput:number;waiting:number;failed:number;latency:number|null}[]=[];
  const window:{ms:number;incoming:number;completed:number;failed:number;sum:number}[]=[];
  // In a one-off run emit all clicks in the first millisecond, then let
  // the same service and queue drain without adding more traffic.
  function graph():Pick<Challenge,"nodes"|"edges">{
    const rate=mode==="steady"?config.rate:mode==="one"?1000:1000000;
    return {nodes:[
      {id:"browser",type:"traffic",config:{capacity:rate,delayMs:1}},
      {id:"links",type:"app",config:{capacity,queueLimit,delayMs:config.delay-1}}
    ],edges:[["browser","links"]]};
  }
  const challenge:Challenge={
    id:"throughput",name:"Requests, latency & throughput",difficulty:"Beginner",
    description:"Open an existing short link over an established connection.",
    available:["traffic","app"],...graph(),requestTypes:["GET"],
    generate:()=>({type:"GET",key:"/summer"}),
    workflow:function*(){yield* [];return {ok:true,value:"302 https://example.com/beach"};},
    goals:{durationMs:10000,successFraction:1,p95Ms:200}
  };
  const sim=createSimulation(challenge,components,{onSuccess:ms=>batch.push(ms)});
  let current=sim.snapshot();
  function view(){
    const totals=window.reduce((a,b)=>({ms:a.ms+b.ms,incoming:a.incoming+b.incoming,
      completed:a.completed+b.completed,failed:a.failed+b.failed,sum:a.sum+b.sum}),
      {ms:0,incoming:0,completed:0,failed:0,sum:0});
    const waiting=current.metrics.links.backlog;
    const completed=mode==="steady"?totals.completed:current.successes;
    const latency=completed?Math.round((mode==="steady"?totals.sum:sum)/completed):null;
    return {mode,ms:current.elapsedMs,first,latest,latency,waiting,completed,
      active:current.pending-waiting,arrivals:current.arrivals,successes:current.successes,
      failures:current.failures,failed:mode==="steady"?totals.failed:current.failures,
      incoming:mode==="steady"?totals.incoming:current.arrivals,
      done:mode!=="steady" && current.arrivals>0 && current.pending===0,
      history:history.slice()};
  }
  function tick(){
    if(mode!=="steady"&&current.arrivals&&current.pending===0) return view();
    const previous=current;
    const ms=mode==="one"?20:100;
    if(mode!=="steady"&&!current.arrivals){
      sim.advance(1);
      current=sim.advance(ms-1,false);
    }else current=sim.advance(ms,mode==="steady");
    if(batch.length){
      first??=batch[0];
      latest=batch.at(-1);
    }
    const elapsed=batch.reduce((a,b)=>a+b,0);
    sum+=elapsed;
    window.push({ms,incoming:current.arrivals-previous.arrivals,completed:batch.length,
      failed:current.failures-previous.failures,sum:elapsed});
    batch=[];
    if(window.length>10) window.shift();
    const frame=view();
    if(mode==="steady"&&current.elapsedMs%1000===0){
      history.push({second:frame.ms/1000,incoming:frame.incoming,throughput:frame.completed,
        failed:frame.failed,waiting:frame.waiting,latency:frame.latency});
      if(history.length>12) history.shift();
    }
    return view();
  }
  return {view,tick,edit(next:Settings){
    config=next;
    sim.edit(graph());
  }};
}
export type Frame=ReturnType<ReturnType<typeof trafficRun>["view"]>;
