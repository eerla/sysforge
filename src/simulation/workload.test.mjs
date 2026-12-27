import test from "node:test";
import assert from "node:assert/strict";
import {createSimulation} from "./engine.ts";
import {components} from "./components.ts";
import {urlShortener} from "./challenges.ts";
import {standard,customLoad,withLoad} from "./workload.ts";

const adapter={
  read:key=>({type:"redirect",key}),
  write:(source,i)=>({type:"create",key:source+"-"+i,value:"/show"})
};

test("mix and hot share are deterministic, with writes for an empty store",()=>{
  const load=customLoad({...standard,reads:90,hot:"summer"},adapter);
  const sample=Array.from({length:100},(_,i)=>load.generate(i,"source",["a","summer","b"]));
  assert.equal(sample.filter(r=>r.type==="create").length,10);
  assert.equal(sample.filter(r=>r.key==="summer").length,72);
  assert.equal(load.generate(1,"source",[]).type,"create");
  assert.equal(load.generate(1,"source",["a"]).key,"a");
  assert.throws(()=>customLoad({...standard,reads:101},adapter));
});

for(const [pattern,total] of [["steady",2500],["spike",4500],["growth",5000]]){
  test(pattern+" controls arrivals, preserves data and stops on preset switch",()=>{
    const c=withLoad(urlShortener,{...standard,pattern,reads:100},adapter);
    const sim=createSimulation(c,components);
    sim.setWorkload(3);
    sim.advance(1000);
    sim.advance(500,false);
    assert.equal(sim.snapshot().loadMs,1000);
    const end=sim.advance(4000);
    assert.equal(end.arrivals,total);
    assert.equal(end.failures,0);
    sim.setWorkload(0);
    assert.equal(sim.advance(1000).arrivals,total+500);
    assert.ok(sim.contents("db").some(r=>r.key==="gig7"));
  });
}
test("a live profile can be reapplied without losing queued work or reusing write IDs",()=>{
  const sim=createSimulation(urlShortener,components);
  const load=customLoad({...standard,reads:0},adapter);
  sim.setWorkload(3,load);
  sim.advance(500);
  sim.setWorkload(3,load);
  sim.advance(500);
  const end=sim.advance(100,false);
  assert.equal(end.successes,500);
  assert.equal(end.failures,0);
});
