import test from "node:test";
import assert from "node:assert/strict";
import {createSimulation} from "./engine.ts";
import {components} from "./components.ts";
import {urlShortener} from "./challenges.ts";
import {cleanLayout} from "./planning.ts";
import {course} from "../app/playground/url-shortener/course.ts";

function graph(mode,primaryOnly=false){
  return {...urlShortener,nodes:[
    {id:"fans",type:"traffic"},{id:"api",type:"app"},
    {id:"a",type:"database",seed:{summer:"/beach",bay:"/lake"},pair:mode?{peer:"b",mode,primaryOnly}:undefined},
    ...mode?[{id:"b",type:"database"}]:[]
  ],edges:[["fans","api"],["api","a"],...mode?[["api","b"]]:[]]};
}
const open=(sim,key="summer")=>sim.send("fans",{type:"redirect",key});
const update=sim=>sim.send("fans",{type:"update",key:"summer",value:"/snow"});
const record=(sim,id,key="summer")=>sim.contents(id).find(r=>r.key===key)?.value;

test("live split, edit, merge and snapshot preserve one authoritative value",()=>{
  const sim=createSimulation(graph(),components);
  sim.edit(graph("shard"));
  assert.equal(record(sim,"a"),undefined);
  assert.equal(record(sim,"b"),"/beach");
  assert.equal(record(sim,"a","bay"),"/lake");
  update(sim);
  sim.edit(graph("replica"));
  assert.equal(record(sim,"a"),"/snow");
  assert.equal(record(sim,"b"),"/snow");
  sim.edit(graph());
  assert.equal(open(sim).result.value,"/snow");
  assert.equal(sim.contents("a").length,2);
});
test("replicas lag, read routing can be pinned, offline copies catch up in order",()=>{
  const sim=createSimulation(graph("replica"),components);
  update(sim);
  assert.equal(open(sim).result.value,"/snow");
  assert.equal(open(sim).result.value,"/beach");
  sim.edit(graph("replica",true));
  assert.equal(open(sim).result.value,"/snow");
  assert.equal(open(sim).result.value,"/snow");
  sim.setOnline("b",false);
  sim.advance(4000,false);
  assert.equal(record(sim,"b"),"/beach");
  sim.setOnline("b",true);
  sim.advance(100,false);
  assert.equal(record(sim,"b"),"/snow");
  sim.send("fans",{type:"delete",key:"summer"});
  sim.advance(3100,false);
  assert.equal(record(sim,"b"),undefined);
  sim.setOnline("a",false);
  assert.equal(update(sim).result.ok,false);
});
test("a shard outage affects only its own keys and saved plans retain roles",()=>{
  const c=graph("shard");
  const sim=createSimulation(c,components);
  sim.setOnline("a",false);
  assert.equal(open(sim,"bay").result.ok,false);
  assert.equal(open(sim).result.ok,true);
  assert.equal(cleanLayout({...c,offline:[]}).nodes[2].pair.mode,"shard");
  assert.throws(()=>sim.edit({...c,edges:c.edges.slice(0,2)}));
  assert.throws(()=>createSimulation({...c,databasePairs:false},components));
});
for(const mode of ["replica","shard"])test(mode+" missions verify database reads and background traffic reaches both nodes",()=>{
  const c=graph(mode);
  const sim=createSimulation(c,components);
  let progress={done:[],facts:{}};
  for(const key of ["summer",mode==="replica"?"summer":"bay"]){
    const trace=open(sim,key);
    progress=course.observe(progress,{...c,stats:sim.snapshot()},{request:{type:"redirect",key},trace});
  }
  assert.ok(progress.done.includes(mode));
  const stats=sim.advance(1000);
  assert.ok(stats.metrics.a.received>100&&stats.metrics.b.received>100);
  assert.throws(()=>sim.edit(graph()));
});
