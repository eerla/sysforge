import {urlShortener} from "./challenges.ts";
import {components} from "./components.ts";
import {createSimulation} from "./engine.ts";
import type {Challenge} from "./types.ts";

export const initial = {rate:800, app:1000, db:1500};
export const limit = 3000;
export type Settings = typeof initial;
export type Stage = "app" | "db";

function graph({rate,app,db}:Settings):Pick<Challenge,"nodes"|"edges"> {
  return {
    nodes:[
      {id:"visitors",type:"traffic",config:{capacity:rate,delayMs:1}},
      {id:"app",type:"app",config:{capacity:app,delayMs:39,queueLimit:limit}},
      {id:"db",type:"database",config:{capacity:db,delayMs:60,queueLimit:limit},
        seed:{summer:"https://example.com/beach"}},
    ],
    edges:[["visitors","app"],["app","db"]]
  };
}

export function createRun(){
  let config=initial;
  let latencySum=0;
  const sim=createSimulation({...urlShortener,...graph(config),
    generate:()=>({type:"redirect",key:"summer"})
  },components,{onSuccess:ms=>{latencySum+=ms}});
  let previous=sim.snapshot();
  function tick(){
    latencySum=0;
    const now=sim.advance(1000);
    function stage(id:Stage){
      const n=now.metrics[id], p=previous.metrics[id];
      return {started:n.started-p.started,waiting:n.backlog,change:n.backlog-p.backlog,
        rejected:n.rejected-p.rejected,received:n.received-p.received};
    }
    const replies=now.successes-previous.successes;
    const frame={config,app:stage("app"),db:stage("db"),replies,
      second:now.elapsedMs/1000,errors:now.failures-previous.failures,
      latency:replies?Math.round(latencySum/replies):null};
    previous=now;
    return frame;
  }
  // Start with an established flow so first-time visitors see the normal wait.
  tick();
  return {tick,edit(next:Settings){
    sim.edit(graph(next));
    config=next;
  }};
}
export type Frame=ReturnType<ReturnType<typeof createRun>["tick"]>;
