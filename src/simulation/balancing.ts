import {components} from "./components.ts";
import {live,preset,simulation,type Server} from "./scaling.ts";
import type {Context,Decision} from "./types.ts";

export type Method="round"|"weighted"|"least";
export type Backend=Server & {weight:number};
export type Setup={servers:Backend[];rate:number;method:Method};
export function baseline():Setup{
  return {rate:1800,method:"round",servers:preset(3).servers.map((n,i)=>({
    ...n,cores:i===0?2:4,weight:i===0?1:2,delayMs:4
  }))};
}

function routing(initial:Setup){
  let config=initial;
  const scores=new Map<string,number>();
  function route(c:Context):Decision{
    if(config.method==="round") return components.balancer.process(c);
    const ready=c.targets.filter(c.healthy);
    if(!ready.length) return {error:"no-healthy-target"};
    if(config.method==="least"){
      // One outstanding request per connection in this experiment.
      const loads=ready.map(id=>c.outstanding!(id));
      const min=Math.min(...loads);
      const tied=ready.filter((_,i)=>loads[i]===min);
      return {route:tied[c.cursor++%tied.length]};
    }
    // Smooth weighted round robin. Carry each server's remaining credit forward.
    let total=0, best=-Infinity, winner=ready[0];
    for(const id of ready){
      const weight=config.servers.find(n=>n.id===id)!.weight;
      total+=weight;
      const score=(scores.get(id)??0)+weight;
      scores.set(id,score);
      if(score>best){winner=id;best=score}
    }
    scores.set(winner,best-total);
    return {route:winner};
  }
  return {route,edit(next:Setup){scores.clear();config=next}};
}
const graph=(s:Setup)=>({servers:s.servers,lb:{online:true,capacity:8000}});

// Advance a separate copy by one millisecond per arrival. Observe the exact
// outstanding counts at dispatch, before the chosen server receives the job.
export function routingDemo(setup:Setup){
  const policy=routing(setup);
  let number=0;
  let decision={number,target:"",open:[] as number[]};
  const sim=simulation(graph(setup),1000,undefined,c=>{
    const result=policy.route(c);
    decision={number:++number,target:"route" in result?result.route:"",
      open:setup.servers.map(n=>c.outstanding!(n.id))};
    return result;
  });
  return ()=>{
    const before=number;
    for(let i=0;i<10&&number===before;i++)sim.advance(1);
    return decision;
  };
}
export function balancing(initial:Setup){
  let config=initial;
  const policy=routing(initial);
  const route=policy.route;
  const sim=live(graph(config),config.rate,route);
  let prev=sim.view();
  let freshTicks=0;
  const samples:Record<string,number>[]=[];
  function view(){
    const frame=sim.view();
    const received=Object.fromEntries(config.servers.map(n=>[n.id,samples.reduce((sum,x)=>sum+x[n.id],0)]));
    return {...frame,received,settling:freshTicks<4};
  }
  function tick(){
    freshTicks++;
    const frame=sim.tick();
    samples.push(Object.fromEntries(config.servers.map(n=>[n.id,frame.metrics[n.id].received-prev.metrics[n.id].received])));
    if(samples.length>4) samples.shift();
    prev=frame;
    return view();
  }
  for(let i=0;i<5;i++) tick();
  return {tick,view,edit(next:Setup){
    policy.edit(next);
    freshTicks=0;
    config=next;
    sim.edit(graph(next),next.rate);
    return view();
  }};
}
