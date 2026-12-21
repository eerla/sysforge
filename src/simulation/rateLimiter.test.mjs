import test from "node:test";
import assert from "node:assert/strict";
import {createSimulation} from "./engine.ts";
import {components} from "./components.ts";
import {rateLimiter,distributedLimiter} from "./challenges.ts";
import {Quota} from "./quota.ts";
import {rateReport} from "./rateReport.ts";

function setup(profile,spec=rateLimiter){
  const sim=createSimulation(spec,components);
  sim.setWorkload(profile);
  return sim;
}
const shared={...distributedLimiter,edges:distributedLimiter.edges.map(([a,b])=>[a,b==="counterB"?"counterA":b])};

test("identical bursts show the fixed reset loophole and a strict rolling limit",()=>{
  const fixed=setup(0).advance(6500),rolling=setup(2).advance(6500);
  assert.equal(fixed.arrivals,60);
  assert.equal(fixed.successes,60);
  assert.equal(rolling.arrivals,60);
  assert.equal(rolling.successes,30);
  assert.equal(rolling.reasons["rate-limited"],30);
  assert.equal(rateReport(fixed,0).peak,20);
  assert.equal(rateReport(rolling,2).peak,10);
  assert.ok(rateReport(fixed,0).passed && rateReport(rolling,2).passed);
  const repeated=setup(2);
  repeated.advance(987);
  assert.deepEqual(repeated.advance(5513),rolling);
});

test("bucket size is independent of refill rate and idle time never overfills it",()=>{
  const original=setup(1).advance(6500);
  assert.equal(original.successes,21);
  assert.ok(!rateReport(original,1).passed);
  const tuned=setup(1,{...rateLimiter,nodes:rateLimiter.nodes.map(n=>n.type==="limiter"?{...n,config:{burst:6}}:n)});
  assert.ok(rateReport(tuned.advance(6500),1).passed);
  const q=new Quota(),check=t=>q.check("A",t,"token",{limit:3,windowMs:1000,burst:1});
  assert.ok(check(0).allowed);
  assert.equal(check(333).retryMs,1);
  assert.ok(check(334).allowed);
  assert.ok(check(10000).allowed);
  assert.equal(check(10000).retryMs,334);
});

test("sliding expiry is exact, denied traffic does not spend allowance and clients are independent",()=>{
  const q=new Quota(),check=(ms,key="A")=>q.check(key,ms,"sliding",{limit:1,windowMs:1000});
  assert.ok(check(25).allowed);
  assert.equal(check(30).retryMs,995);
  assert.ok(check(30,"B").allowed);
  assert.equal(check(1024).retryMs,1);
  assert.ok(check(1025).allowed);
});

test("sharing an atomic counter changes the global outcome through real wires",()=>{
  const split=setup(3,distributedLimiter).advance(6500);
  assert.equal(split.successes,60);
  assert.ok(!rateReport(split,3).passed);
  const s=setup(3,distributedLimiter);
  s.edit(shared);
  const single=s.advance(6500);
  assert.equal(single.metrics.counterB.received,0);
  assert.equal(single.metrics.counterA.quota.denied,30);
  assert.ok(rateReport(single,3).passed);
  const concurrent=setup(3,{...shared,nodes:shared.nodes.map(n=>n.type==="traffic"?{...n,config:{capacity:2000}}:
    n.type==="limiter"?{...n,config:{limit:1}}:n)}).advance(860);
  const [a,b]=concurrent.checks.recent;
  assert.equal(a.ms,b.ms);
  assert.notEqual(a.app,b.app);
  assert.ok(a.allowed && !b.allowed);
});

test("manual rejections return through the app, service failures stay separate from throttling",()=>{
  const s=setup(2);
  const send=key=>s.send("clients",{type:"access",key,strategy:"sliding"});
  for(let i=0;i<10;i++) assert.ok(send("Alice").result.ok);
  const blocked=send("Alice");
  assert.equal(blocked.result.reason,"rate-limited");
  assert.equal(blocked.steps.at(-1).node,"clients");
  assert.equal(blocked.steps.at(-1).action,"client-error");
  assert.ok(send("Bob").result.ok);
  s.advance(1000,false);
  assert.ok(send("Alice").result.ok);
  s.setOnline("quota",false);
  assert.equal(send("Alice").result.reason,"quota/offline");
  const r=rateReport(s.snapshot(),2);
  assert.equal(r.limited,1);
  assert.equal(r.errors,1);
  const broken=setup(0,{...rateLimiter,edges:[["clients","api"]]}).advance(6500);
  assert.equal(rateReport(broken,0).errors,60);
  assert.equal(rateReport(broken,0).limited,0);
});
