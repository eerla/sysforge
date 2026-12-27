import test from "node:test";
import assert from "node:assert/strict";
import {urlShortener as base} from "./challenges.ts";
import {startViral} from "./viral.ts";
const adapter={read:key=>({type:"redirect",key}),write:(source,i)=>({type:"create",key:"new"+i,value:"/show/"+i})};
function trial(app,db,cache=false){
  const nodes=base.nodes.map(n=>({...n,config:{capacity:({app,database:db,traffic:1})[n.type]}}));
  const edges=[...base.edges];
  if(cache){nodes.push({id:"redis",type:"cache"});edges.push(["api","redis"])}
  const before=JSON.stringify(nodes);
  let hot=0;
  const tick=startViral({...base,nodes,edges},{...adapter,read:key=>{if(key==="summer")hot++;return adapter.read(key)}});
  const r=Array.from({length:30},tick).at(-1);
  assert.equal(JSON.stringify(nodes),before);
  assert.equal(hot,30400);
  assert.deepEqual(r.samples.map(s=>s.arrivals),[500,3000,500].flatMap(n=>Array(10).fill(n)));
  return r;
}
test("viral link overloads Starter and supports different solutions",()=>{
  const starter=trial(1500,1000);
  assert.equal(starter.met,false);
  assert.ok(starter.queue>0);
  assert.equal(starter.node,"db");
  assert.equal(starter.stats.metrics.db.peakQueue,starter.queue);
  assert.equal(starter.peakIn.api,3000);
  assert.equal(starter.peakIn.db,1500);
  assert.ok(starter.moving.includes(JSON.stringify(["api","db"])));
  assert.equal(trial(3000,3000).met,true);
  const cached=trial(3000,1000,true);
  assert.equal(cached.met,true);
  assert.ok(cached.stats.metrics.redis.hits>30000);
  assert.ok(cached.peakIn.db<1000);
});
test("viral budget cannot be bypassed by scaling everything",()=>{
  const r=trial(4500,3000);
  assert.ok(r.fast&&r.reliable&&!r.met);
  assert.throws(()=>startViral({...base,nodes:[]},adapter),/one traffic/);
});
