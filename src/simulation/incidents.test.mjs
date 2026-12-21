import test from "node:test";
import assert from "node:assert/strict";
import { createSimulation } from "./engine.ts";
import { components } from "./components.ts";
import { urlShortener as links } from "./challenges.ts";
import { startIncident, trialNodes } from "./incidents.ts";

const cached={...links,nodes:[...links.nodes,{id:"hot",type:"cache"}],edges:[...links.edges,["api","hot"]]};
function run(spec,id,profile=0){
  const step=startIncident(createSimulation,spec,components,profile,id);
  let report;
  for(let i=0;i<30;i++){
    report=step();
    const s=report.current;
    assert.equal(s.arrivals,s.successes+s.pending+s.failures);
    assert.equal(s.elapsedMs,(i+1)*1000);
  }
  assert.ok(report.done);
  assert.throws(step);
  return report;
}

test("outage is repeatable and only wired redundancy improves success",()=>{
  const one=run(links,"api");
  assert.deepEqual(one,run(links,"api"));
  assert.ok(!one.met && one.samples[10].failures>0);
  assert.equal(one.samples[9].failures,0);
  assert.equal(one.samples.at(-1).failures,0);
  assert.equal(one.samples.at(-1).successes,500);
  const nodes=[...links.nodes,{id:"second",type:"app"},{id:"lb",type:"balancer"}];
  const idle=run({...links,nodes},"api");
  assert.equal(idle.fraction,one.fraction);
  const two=run({...links,nodes,edges:[["fans","lb"],["lb","api"],["lb","second"],["api","db"],["second","db"]]},"api");
  assert.ok(two.met && two.exercised);
  assert.equal(two.cost,one.cost+2);
  assert.equal(two.cost,idle.cost);
});

test("restart clears warm entries and misses resume before hits recover",()=>{
  const r=run(cached,"hot");
  assert.equal(r.samples[9].misses,0);
  assert.ok(r.samples[11].failures>0);
  assert.ok(r.samples[15].misses>0);
  assert.equal(r.samples[16].misses,0);
  assert.equal(r.samples[16].failures,0);
});

test("slowdown preserves queues, recovery drains them, two different mitigations pass",()=>{
  const r=run(links,"db");
  assert.equal(r.reduced,200);
  assert.ok(r.samples[14].queue>1000);
  assert.ok(r.samples[15].slow>0);
  assert.equal(r.samples.at(-1).queue,0);
  assert.ok(!r.met && r.current.p95Ms>200);
  const warm=run(cached,"db");
  const scaled=run({...links,nodes:links.nodes.map(n=>n.id==="db"?{...n,config:{capacity:3000}}:n)},"db");
  assert.ok(warm.met && scaled.met && warm.cost<scaled.cost);
  assert.ok(!run(cached,"db",1).met);
});

test("trial preserves user input, excludes generated records and leaves live state untouched",()=>{
  const sim=createSimulation(links,components);
  sim.send("fans",{type:"delete",key:"gig7"});
  sim.send("fans",{type:"create",key:"mine",value:"/winter"});
  sim.advance(100);
  const before=sim.snapshot();
  const nodes=trialNodes(links.nodes,sim);
  assert.deepEqual(nodes.find(n=>n.id==="db").seed,{mine:"/winter"});
  assert.ok(run({...links,nodes},"api").exercised);
  assert.deepEqual(sim.snapshot(),before);
});
