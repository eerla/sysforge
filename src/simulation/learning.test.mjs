import test from "node:test";
import assert from "node:assert/strict";
import {createSimulation} from "./engine.ts";
import {components} from "./components.ts";
import {urlShortener} from "./challenges.ts";
import {course} from "../app/playground/url-shortener/course.ts";
import {initial} from "../components/learning/course.ts";
import {predict,diagnose,measure} from "../components/learning/diagnosis.ts";
const exercise=course.missions.find(m=>m.id==="load").exercise;

function build(){
  const graph=structuredClone({nodes:urlShortener.nodes,edges:urlShortener.edges});
  const sim=createSimulation({...urlShortener,...graph},components);
  let progress=initial();
  function observe(event){
    progress=course.observe(progress,{...graph,stats:sim.snapshot()},event);
    return progress.done;
  }
  function send(type,value,key="concert",strategy="invalidate"){
    const request={type,key,value,strategy};
    return observe({request,trace:sim.send("fans",request)});
  }
  function tick(){
    const context={...graph,stats:sim.advance(100)};
    progress=measure(course.observe(progress,context),context,"load",exercise);
    return progress;
  }
  function answer(choice){
    progress.diagnosis=progress.diagnosis?diagnose(progress.diagnosis,choice):predict(choice);
  }
  return {graph,sim,observe,send,tick,answer};
}

test("one live architecture can complete all nine missions",()=>{
  const {graph,sim,observe,send,tick,answer}=build();
  assert.deepEqual(observe(),["wire"]);
  send("create","/summer");
  assert.deepEqual(send("redirect"),["wire","link"]);
  graph.nodes[0].config={capacity:1200};
  sim.edit(graph);
  answer("Neither");
  tick();
  assert.equal(tick().diagnosis.incident.id,"db");
  assert.ok(!observe().includes("load"));
  answer("db");
  graph.nodes[0].config={capacity:500};
  sim.edit(graph);
  for(let i=0;i<10;i++) assert.ok(!tick().done.includes("load"));
  assert.ok(tick().done.includes("load"));
  graph.nodes.push({id:"hot",type:"cache"});
  graph.edges.push(["api","hot"]);
  sim.edit(graph);
  assert.ok(!send("redirect").includes("hit"));
  assert.ok(send("redirect").includes("hit"));
  send("update","/winter");
  assert.ok(send("redirect").includes("fresh"));
  graph.nodes.push({id:"lb",type:"balancer"},{id:"other",type:"app"});
  graph.edges.splice(0,1,["fans","lb"],["lb","api"],["lb","other"],["other","db"]);
  sim.edit(graph);
  assert.ok(!send("redirect").includes("share"));
  assert.ok(send("redirect").includes("share"));
  sim.setOnline("other",false);
  assert.ok(send("redirect").includes("survive"));
  sim.setOnline("other",true);
  sim.advance(500,false);
  graph.edges=graph.edges.filter(([,to])=>to!=="hot");
  const db=graph.nodes.find(n=>n.id==="db");
  db.pair={peer:"copy",mode:"replica"};
  graph.nodes.push({type:"database",id:"copy"});
  graph.edges.push(["api","copy"],["other","copy"]);
  sim.edit(graph);
  assert.ok(!send("redirect").includes("replica"));
  assert.ok(send("redirect").includes("replica"));
  db.pair={peer:"copy",mode:"shard"};
  sim.edit(graph);
  send("create","/beach","summer");
  assert.ok(!send("redirect",undefined,"summer").includes("shard"));
  assert.deepEqual(send("redirect",undefined,"gig7"),course.missions.map(m=>m.id));
});

test("a peak, wrong diagnosis or offline store cannot pass recovery",()=>{
  const {graph,sim,tick,answer}=build();
  graph.nodes[0].config={capacity:1200};
  sim.edit(graph);
  assert.equal(tick().diagnosis,undefined);
  answer("Application server");
  tick();
  answer("api");
  graph.nodes.find(n=>n.id==="db").config={capacity:1500};
  sim.edit(graph);
  for(let i=0;i<15;i++) assert.ok(!tick().done.includes("load"));
  answer("db");
  assert.equal(tick().diagnosis.stableMs,0);
  for(let i=0;i<5;i++) tick();
  sim.setOnline("db",false);
  for(let i=0;i<15;i++) assert.ok(!tick().done.includes("load"));
  sim.setOnline("db",true);
  tick();
  assert.equal(tick().diagnosis.incident,undefined);
});

test("adding capacity recovers at full demand",()=>{
  const {graph,sim,tick,answer}=build();
  graph.nodes[0].config={capacity:1200};
  sim.edit(graph);
  answer("Database");
  tick();tick();
  answer("db");
  graph.nodes.find(n=>n.id==="db").config={capacity:1500};
  sim.edit(graph);
  for(let i=0;i<15;i++) tick();
  assert.ok(tick().done.includes("load"));
});

test("disconnecting the store drains its queue without restoring service",()=>{
  const {graph,sim,tick,answer}=build();
  graph.nodes[0].config={capacity:1200};
  sim.edit(graph);
  answer("Database");
  tick();tick();
  answer("db");
  graph.edges=graph.edges.filter(([,to])=>to!=="db");
  sim.edit(graph);
  for(let i=0;i<20;i++) assert.ok(!tick().done.includes("load"));
  assert.equal(sim.snapshot().metrics.db.backlog,0);
  assert.ok(sim.snapshot().failures>0);
});

test("samples, duplicate creates, missing links and stale reads cannot satisfy the wrong mission",()=>{
  const {graph,sim,send}=build();
  graph.nodes.push({id:"hot",type:"cache"});
  graph.edges.push(["api","hot"]);
  sim.edit(graph);
  send("create","/oops","gig7");
  send("redirect",undefined,"missing");
  assert.deepEqual(send("redirect",undefined,"gig7"),["wire"]);
  send("update","/winter","gig7","database");
  assert.deepEqual(send("redirect",undefined,"gig7"),["wire","hit"]);
  assert.deepEqual(initial().done,[]);
});

test("guide distinguishes a broken entry point from an app without storage",()=>{
  const {graph,sim}=build();
  const advice=()=>course.advise({...graph,stats:sim.snapshot()});
  graph.edges.pop();
  assert.match(advice(),/database/);
  graph.edges.pop();
  assert.match(advice(),/Connect to/);
});

test("first build only offers actions supported by the current graph",()=>{
  const nodes=[], edges=[];
  function next(){
    const stats=createSimulation({...urlShortener,nodes,edges},components).snapshot();
    return course.firstBuild({nodes,edges,stats});
  }
  assert.equal(next().add,"traffic");
  nodes.push({id:"fans",type:"traffic"});
  assert.equal(next().add,"app");
  nodes.push({id:"api",type:"app"});
  assert.deepEqual(next().connect,["fans","api"]);
  edges.push(next().connect);
  assert.equal(next().add,"database");
  nodes.push({id:"links",type:"database"});
  assert.deepEqual(next().connect,["api","links"]);
  edges.push(next().connect);
  assert.equal(next().ready,true);
  edges.pop();
  assert.equal(next().step,5);
  nodes.push({id:"other",type:"app"});
  assert.equal(next(),undefined);
});
