import test from "node:test";
import assert from "node:assert/strict";
import {createSimulation} from "./engine.ts";
import {components} from "./components.ts";
import {pastebin} from "./pastebin.ts";

const setup=stage=>createSimulation(pastebin(stage),components);
const key="p123";
const value="Hello\nworld";
const create={type:"create",key,value,ttlMs:10000};
const open={type:"open",key};

test("database pastes retain text and reject overwrites",()=>{
  const sim=setup(1);
  assert.equal(sim.send("clients",create).result.value,key);
  assert.equal(sim.send("clients",{...create,value:"oops"}).result.reason,"index/duplicate-key");
  assert.equal(sim.send("clients",open).result.value,value);
  assert.deepEqual(sim.trafficKeys("clients"),[key]);
});

test("replay shows the object before its pointer and a failed store prevents reads",()=>{
  const sim=setup(2);
  const trace=sim.send("clients",create);
  const frame=trace.steps.find(h=>h.node==="files"&&h.action==="stored").frame;
  assert.equal(sim.contents("files",frame)[0].value,value);
  assert.deepEqual(sim.contents("index",frame),[]);
  assert.equal(JSON.parse(sim.contents("index")[0].value).object,key);
  sim.setOnline("files",false);
  assert.equal(sim.send("clients",open).result.ok,false);
  sim.setOnline("files",true);
  assert.equal(sim.send("clients",open).result.value,value);
});

test("a late cache fill shares the original deadline across all copies",()=>{
  const sim=setup(3);
  sim.send("clients",create);
  sim.advance(9000,false);
  assert.equal(sim.send("clients",open).result.value,value);
  const copies=sim.inspect(key);
  assert.equal(copies.length,3);
  assert.equal(new Set(copies.map(r=>r.remainingMs)).size,1);
  const hit=sim.send("clients",open);
  assert.equal(hit.result.value,value);
  assert.ok(!hit.steps.some(h=>h.node==="files"||h.node==="index"));
  sim.advance(sim.inspect(key)[0].remainingMs,false);
  assert.deepEqual(sim.inspect(key),[]);
  assert.equal(sim.send("clients",open).result.reason,"unknown-paste");
});

test("early cache eviction allows a fresh read while the paste is live",()=>{
  const spec=pastebin(3);
  spec.nodes.find(n=>n.type==="cache").config={ttlMs:100};
  const sim=createSimulation(spec,components);
  sim.send("clients",create);
  sim.send("clients",open);
  sim.advance(200,false);
  assert.equal(sim.inspect(key).length,2);
  assert.equal(sim.send("clients",open).result.value,value);
  assert.equal(sim.inspect(key).length,3);
});

test("expiry during object fetch never resurrects a body",()=>{
  const sim=setup(3);
  sim.send("clients",create);
  sim.advance(sim.inspect(key)[0].remainingMs-30,false);
  assert.equal(sim.send("clients",open).result.reason,"expired");
  assert.deepEqual(sim.inspect(key),[]);
});

test("background clients create and retrieve from a blank starter",()=>{
  for(const stage of [1,2,3]){
    const sim=setup(stage);
    const stats=sim.advance(1500);
    assert.ok(stats.successes>100);
    assert.equal(stats.failures,0);
    if(stage===3) assert.ok(stats.metrics.hot.hits>0);
  }
});

