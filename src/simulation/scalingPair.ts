import {live,routed,type Design} from "./scaling.ts";

export type EventType="steady"|"failure"|"spike";
export function withoutLargest(d:Design):Design {
  const largest=d.servers.filter(n=>n.online && routed(d,n) && d.lb?.online!==false)
    .sort((a,b)=>b.cores-a.cores)[0];
  return {...d,servers:d.servers.map(n=>n===largest?{...n,online:false}:n)};
}

// A shared clock keeps both independent simulations on the same workload.
export function pairedRun(left:Design,right:Design,event:EventType){
  const sides=[left,right].map(design=>{
    const engine=live(design,2000);
    for(let i=0;i<5;i++) engine.tick();
    return {engine,design,frame:engine.view(),failed:0};
  });
  let step=0;
  function view(){
    return {seconds:step/4,rate:event==="spike" && step>0 && step<=8?4000:2000,
      sides:sides.map(({design,frame,failed})=>({design,frame,failed}))};
  }
  function tick(){
    step++;
    for(const side of sides){
      if(step===1 && event==="failure"){
        side.design=withoutLargest(side.design);
        side.engine.edit(side.design,2000);
      }
      if(event==="spike"&&(step===1||step===9)) side.engine.edit(side.design,step===1?4000:2000);
      side.frame=side.engine.tick();
      if(step%4===0) side.failed+=side.frame.failed;
    }
    return view();
  }
  return {view,tick};
}

export function readSaved(raw:string|null):Design[]{
  if(!raw) return [];
  const values:unknown=JSON.parse(raw);
  if(!Array.isArray(values)) return [];
  return values.filter((d):d is Design=>d && Array.isArray(d.servers) &&
    d.servers.length>=1 && d.servers.length<=8 &&
    d.servers.every((n:Design["servers"][number])=>n && typeof n.id==="string" && /^S[0-9]+$/.test(n.id) &&
      [2,4,8,16].includes(n.cores) && typeof n.online==="boolean" && typeof n.connected==="boolean") &&
    new Set(d.servers.map((n:Design["servers"][number])=>n.id)).size===d.servers.length &&
    (d.lb===undefined || (d.lb && [1000,2000,4000,8000].includes(d.lb.capacity) && typeof d.lb.online==="boolean")));
}
