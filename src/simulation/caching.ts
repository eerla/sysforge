import {urlShortener} from "./challenges.ts";
import {components} from "./components.ts";
import {createSimulation} from "./engine.ts";
import type {Challenge} from "./types.ts";

export const beach="https://example.com/beach";
export const winter="https://example.com/winter";
export const initial={rate:800,app:2500,db:1500,cache:false,ttlMs:5000};
export type Settings=typeof initial;

function graph(s:Settings):Pick<Challenge,"nodes"|"edges">{
  // Bypass only changes the route. An existing copy keeps its own expiry.
  return {nodes:[
    {id:"visitors",type:"traffic",config:{capacity:s.rate,delayMs:1}},
    {id:"api",type:"app",config:{capacity:s.app,delayMs:3,queueLimit:3000}},
    {id:"db",type:"database",config:{capacity:s.db,delayMs:12,queueLimit:3000},seed:{summer:beach}},
    {id:"cache",type:"cache",config:{capacity:10000,delayMs:1,queueLimit:500,entries:1000,ttlMs:s.ttlMs}}
  ],edges:s.cache?[["visitors","api"],["api","cache"],["api","db"]]:[["visitors","api"],["api","db"]]};
}

export function createRun(settings=initial){
  let config=settings;
  let latencySum=0;
  const sim=createSimulation({...urlShortener,...graph(config),
    generate:()=>({type:"redirect",key:"summer"})
  },components,{onSuccess:ms=>{latencySum+=ms}});
  function tick(){
    const previous=sim.snapshot();
    latencySum=0;
    const now=sim.advance(1000);
    const replies=now.successes-previous.successes;
    const hits=now.metrics.cache.hits-previous.metrics.cache.hits;
    const misses=now.metrics.cache.misses-previous.metrics.cache.misses;
    return {
      replies,errors:now.failures-previous.failures,
      latency:replies?Math.round(latencySum/replies):null,
      lookups:now.metrics.db.started-previous.metrics.db.started,
      waiting:now.metrics.db.backlog,hits,misses,
      hitRate:hits+misses?Math.round(100*hits/(hits+misses)):null
    };
  }
  function view(){
    const copy=sim.contents("cache")[0];
    const destination=sim.contents("db")[0].value;
    return {config,copy,destination,stale:!!copy&&copy.value!==destination,
      online:sim.snapshot().metrics.cache.online};
  }
  return {tick,view,
    edit(next:Settings){sim.edit(graph(next));config=next;},
    open:()=>sim.send("visitors",{type:"redirect",key:"summer"}),
    updateDatabase:(value:string)=>sim.send("visitors",{type:"update",key:"summer",value,strategy:"database"}),
    clearCache:()=>sim.send("visitors",{type:"invalidate",key:"summer"}),
    setOnline:(online:boolean)=>sim.setOnline("cache",online),
    advance:(ms:number)=>sim.advance(ms,false),
    snapshot:sim.snapshot,copies:sim.copies,contents:sim.contents,inspect:sim.inspect
  };
}
export type Trace=ReturnType<ReturnType<typeof createRun>["open"]>;

export function trafficPair(){
  const settings={...initial,rate:2000,ttlMs:30000};
  const direct=createRun(settings);
  const warm=createRun({...settings,cache:true});
  warm.open();
  let second=0;
  return ()=>({second:++second,direct:direct.tick(),warm:warm.tick()});
}

// Collapse adjacent operations at the same node into one visible arrival.
// The last hop at that node contains the result of the operation.
export function cacheFrames(trace:Trace){
  const operation=trace.steps[0].action;
  let error=false;
  return trace.steps.flatMap((hop,i,steps)=>{
    if(hop.failure||hop.action==="failure")error=true;
    if(steps[i+1]?.node===hop.node)return [];
    const {node,action,storage=[]}=hop;
    const db=storage.find(c=>c.id==="db")?.value;
    const copy=storage.find(c=>c.id==="cache");
    const stale=!!copy?.value&&copy.value!==db;
    const previous=steps[i-1]?.action;
    let label="";
    if(node==="visitors"){
      if(i===0)label=operation==="update"?"Change the saved destination.":operation==="invalidate"?"Remove the temporary copy.":"The visitor opens sf.test/summer.";
      else if(error)label="503 · The visitor receives an error.";
      else if(operation==="redirect")label="302 · The browser follows the redirect.";
      else label="The app confirms the change.";
    }else if(node==="api"){
      if(error)label="The app has no automatic fallback. It returns an error.";
      else if(action==="route")label=operation==="update"?"The app updates only the database.":operation==="invalidate"?"The app asks the cache to forget /summer.":
        steps[i+1]?.node==="cache"?"The app checks for a temporary copy.":"The app goes directly to the database.";
      else if(previous==="miss")label="The app asks the database for /summer.";
      else if(steps[i+1]?.action==="put")label="The app sends the answer to the cache for next time.";
      else label=operation==="redirect"?"The app sends the destination back to the visitor.":"The app receives confirmation.";
    }else if(node==="cache"){
      if(error)label="Cache offline. The lookup failed.";
      else if(action==="miss")label="Miss · There is no saved copy yet.";
      else if(action==="hit")label=stale?"Stale hit · The copy still points to the old destination.":"Hit · The cache has the destination.";
      else if(action==="stored")label="Copy saved. Its lifetime starts now.";
      else label="Copy cleared. The database is unchanged.";
    }else if(node==="db")label=action==="stored"?"Database updated. The cache was left alone.":"The database returns the saved destination.";
    return [{node,action,label,error,db,copy,stale,ms:hop.ms}];
  });
}
