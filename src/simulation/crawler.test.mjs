import test from "node:test";
import assert from "node:assert/strict";
import {crawler,duplicateExample,summarize} from "./crawler.ts";
import {createSimulation} from "./engine.ts";
import {components} from "./components.ts";

const create=c=>createSimulation(c,components);
const run=c=>create(c).advance(6000);

test("discovery waits on a real worker and resumes after reconnecting",()=>{
  const c=crawler(1);
  const sim=create({...c,edges:c.edges.slice(0,2)});
  const waiting=sim.advance(1000);
  assert.equal(waiting.metrics.jobs.broker.queued,1);
  assert.equal(waiting.arrivals,1);
  sim.edit(c);
  const done=sim.advance(5000);
  assert.equal(done.arrivals,6);
  assert.equal(summarize(done.activity).visited.size,6);
});

test("scheduler shares start times across workers without blocking unrelated hosts",()=>{
  const c=crawler(2);
  assert.ok(summarize(run(c).activity).rushed>0);
  c.nodes.find(n=>n.id==="pace").config.gapMs=500;
  c.nodes.push({id:"extra",type:"worker",config:{capacity:10,queueLimit:4,delayMs:300}});
  c.edges.push(["jobs","extra"]);
  const report=summarize(run(c).activity);
  assert.equal(report.rushed,0);
  assert.equal(report.visited.size,6);
  assert.equal(report.starts[1].key,"blog.test/");
});

test("atomic claims suppress cycles and simultaneous discoveries across two sources",()=>{
  const c=crawler(3);
  assert.ok(summarize(run(c).activity).repeated>0);
  c.nodes.push({id:"second",type:"traffic",config:{capacity:100}});
  c.edges.push(["second","frontier"],["frontier","seen"]);
  const sim=create(c);
  const report=summarize(sim.advance(6000).activity);
  assert.equal(report.skipped,4);
  assert.equal(report.repeated,0);
  assert.equal(report.starts.length,6);
  assert.equal(sim.contents("seen").length,6);
});

test("first timeout dead letters with one attempt and recovers on retry without re-claiming",()=>{
  const c=crawler(4);
  const failed=run(c);
  assert.equal(failed.metrics.jobs.broker.dead,1);
  assert.equal(summarize(failed.activity).visited.size,5);
  c.nodes.find(n=>n.id==="jobs").config.maxAttempts=2;
  const done=run(c);
  const report=summarize(done.activity);
  assert.equal(done.metrics.jobs.broker.dead,0);
  assert.equal(report.visited.size,6);
  assert.equal(report.rushed,0);
  assert.equal(report.recovered,true);
  assert.equal(report.repeated,0);
});

test("an offline scheduler holds registered jobs until restored",()=>{
  const sim=create(crawler(2));
  sim.advance(80);
  sim.setOnline("pace",false);
  assert.equal(sim.advance(500).metrics.jobs.broker.queued,1);
  sim.setOnline("pace",true);
  assert.equal(summarize(sim.advance(5420).activity).visited.size,6);
});


test("crawl evidence uses actual finishes, then shows skipped discoveries after repair",()=>{
  const c=crawler(3);
  const events=run(c).activity;
  const example=duplicateExample(events);
  const times=events.filter(e=>e.key===example.key&&e.action==="finished").map(e=>e.ms);
  assert.deepEqual([example.first,example.again],times.slice(0,2));
  c.edges.push(["frontier","seen"]);
  const repaired=run(c).activity;
  const skip=duplicateExample(repaired);
  assert.ok(repaired.some(e=>e.key===skip.key&&e.action==="skipped"&&e.ms===skip.skipped));
  assert.equal(duplicateExample([]),undefined);
});
