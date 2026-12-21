import test from "node:test";
import assert from "node:assert/strict";
import {createSimulation} from "./engine.ts";
import {components} from "./components.ts";
import {initial} from "../components/learning/course.ts";
import {learning as paste} from "../app/playground/pastebin/learning.ts";
import {learning as mail} from "../app/playground/notifications/learning.ts";
import {learning as rate} from "../app/playground/rate-limiter/learning.ts";
import {learning as crawl} from "../app/playground/web-crawler/learning.ts";
import {notifications,rateLimiter,distributedLimiter,notificationIntake} from "./challenges.ts";
import {crawler} from "./crawler.ts";
import {pastebin} from "./pastebin.ts";

function lab(course,stage,spec,profile=0){
  const sim=createSimulation(spec,components);
  sim.setWorkload(profile);
  let progress=initial();
  function observe(event){
    progress=course.observe(progress,{...spec,stage,stats:sim.snapshot()},event);
    return progress.done.includes(course.missions[stage].id);
  }
  function send(request){
    const trace=sim.send(spec.nodes[0].id,request);
    observe({request,trace});
    return trace;
  }
  return {sim,observe,send};
}

test("a 50 MiB file is rejected in a small DB, but fits in object storage with a short pointer",()=>{
  const a=lab(paste,0,pastebin(1)), b=lab(paste,1,pastebin(2));
  const dump={type:"create",value:"preview",bytes:50*1048576,key:"large"};
  assert.match(a.send(dump).result.reason,/storage-full/);
  assert.equal(a.sim.contents("index").length,0);
  a.send({...dump,bytes:100});
  assert.equal(a.send({type:"open",key:"large"}).result.value,"preview");
  assert.ok(a.observe());
  assert.ok(b.send(dump).result.ok);
  const m=b.sim.snapshot().metrics;
  assert.equal(m.files.storage.bytes,dump.bytes);
  assert.ok(m.index.storage.bytes<100);
  assert.ok(b.send({type:"open",key:"large"}).elapsedMs>=500);
  assert.ok(b.observe());
});

test("expiration requires a cache hit and the deadline, not an arbitrary 404",()=>{
  const {sim,observe,send}=lab(paste,2,pastebin(3));
  const open={type:"open",key:"hot"};
  send(open);
  send({type:"create",key:"hot",value:"test",ttlMs:5000,bytes:51200});
  send(open);send(open);
  assert.equal(observe(),false);
  assert.equal(sim.snapshot().metrics.hot.storage.bytes,51200);
  sim.advance(5000,false);
  send(open);
  assert.ok(observe());
  for(const m of Object.values(sim.snapshot().metrics)) if(m.storage) assert.equal(m.storage.bytes,0);
});

test("intake and receipt are different milestones and a lost acknowledgement delivers once",()=>{
  const request={type:"publish",key:"sample-1",value:"Hello",fault:"lost-ack"};
  const intake=lab(mail,0,notificationIntake);
  intake.send(request);
  assert.ok(intake.observe());
  const {sim,observe,send}=lab(mail,1,notifications);
  send(request);
  assert.equal(observe(),false);
  sim.advance(1000,false);
  const q=sim.snapshot().metrics.outbox.broker;
  assert.equal(q.inbox.length,1);
  assert.equal(q.inbox[0].value,"Hello");
  assert.equal(q.duplicates,1);
  assert.ok(observe());
});

test("notification timed checks use the delivery report for each scenario",()=>{
  for(let i=0;i<4;i++){
    const {sim,observe}=lab(mail,i+1,notifications,i);
    sim.advance(14000);
    assert.equal(observe(),i!==2);
  }
});

test("rate lessons use actual checks, including per-decision budget settings",()=>{
  for(let i=0;i<4;i++){
    const {sim,observe}=lab(rate,i,i===3?distributedLimiter:rateLimiter,i);
    const stats=sim.advance(6500);
    assert.equal(observe(),i===0||i===2);
    assert.equal(stats.checks.recent[0].window,1000);
    if(i===1) assert.equal(stats.checks.recent[0].balance,4);
  }
});

test("crawler missions evaluate host spacing, repeats and retries and record discovery parents",()=>{
  for(let i=0;i<4;i++){
    const {sim,observe}=lab(crawl,i,crawler(i+1));
    const stats=sim.advance(6000);
    assert.equal(observe(),i===0);
    assert.ok(stats.activity.some(e=>e.parent==="docs.test/"&&e.key==="docs.test/guide"));
  }
});

test("guided hints lead to passing configurations for all six initially failing timed missions",()=>{
  const slow=structuredClone(notifications.nodes);
  slow.find(n=>n.type==="worker").config={capacity:4000};
  const bucket=structuredClone(rateLimiter.nodes);
  bucket.find(n=>n.type==="limiter").config={burst:6};
  const shared={...distributedLimiter,edges:distributedLimiter.edges.map(([a,b])=>[a,b==="counterB"?"counterA":b])};
  const paced=crawler(2),unique=crawler(3),retry=crawler(4);
  paced.nodes.find(n=>n.type==="scheduler").config.gapMs=500;
  unique.edges.push(["frontier","seen"]);
  retry.nodes.find(n=>n.type==="queue").config.maxAttempts=2;
  for(const [course,index,spec,profile,ms] of [
    [mail,3,{...notifications,nodes:slow},2,14000],
    [rate,1,{...rateLimiter,nodes:bucket},1,6500],
    [rate,3,shared,3,6500],
    [crawl,1,paced,0,6000],
    [crawl,2,unique,0,6000],
    [crawl,3,retry,0,6000]
  ]){
    const {sim,observe}=lab(course,index,spec,profile);
    sim.advance(ms);
    assert.ok(observe(),course.missions[index].title);
  }
});
