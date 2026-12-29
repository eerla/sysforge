import test from "node:test";
import assert from "node:assert/strict";
import {notifications as spec} from "./challenges.ts";
import {components} from "./components.ts";
import {createSimulation} from "./engine.ts";
import {deliveryReport} from "./deliveryReport.ts";

function setup(profile=0,graph=spec){
  const sim=createSimulation({...spec,...graph},components);
  sim.setWorkload(profile);
  return sim;
}
const configure=(id,config)=>({...spec,nodes:spec.nodes.map(n=>n.id===id?{...n,config}:n)});
const send=(sim,fault)=>sim.send("events",{type:"publish",key:"sample",value:"Hello",fault});
function check(stats){
  assert.equal(stats.arrivals,stats.successes+stats.failures+stats.pending);
  const r=deliveryReport(stats,0);
  assert.equal(stats.successes,r.remaining+r.dead+r.delivered);
  return r;
}
test("manual acceptance precedes processing and completion, even with no new traffic",()=>{
  const sim=setup();
  const trace=send(sim);
  assert.equal(trace.result.value,"accepted");
  assert.ok(trace.steps.some(h=>h.node==="outbox" && h.action==="accepted"));
  assert.equal(trace.steps.at(-1).node,"events");
  assert.equal(check(sim.snapshot()).ready,1);
  assert.equal(check(sim.advance(1,false)).active,1);
  assert.equal(check(sim.advance(19,false)).delivered,1);
  assert.equal(sim.snapshot().arrivals,1);
  const full=setup().advance(14000);
  assert.equal(full.arrivals,12000);
  assert.equal(check(full).delivered,12000);
  assert.deepEqual(deliveryReport(full,0).issues,[]);
});

test("bounded queue rejects excess publishes; offline queue retains accepted work",()=>{
  const graph=configure("outbox",{entries:1});
  const sim=setup(0,{...graph,edges:graph.edges.slice(0,2)});
  send(sim);
  assert.equal(send(sim).result.reason,"outbox/buffer-full");
  sim.setOnline("outbox",false);
  assert.equal(send(sim).result.reason,"outbox/offline");
  sim.edit(graph);
  assert.equal(check(sim.advance(100,false)).ready,1);
  sim.setOnline("outbox",true);
  assert.equal(check(sim.advance(100,false)).delivered,1);
  const broken=setup(0,{...spec,edges:[["events","api"]]});
  assert.match(send(broken).result.reason,/missing-queue/);
  assert.equal(check(broken.snapshot()).remaining,0);
});

test("10x spike is deterministic, drains after recovery, smaller buffers reject",()=>{
  const a=setup(1),b=setup(1);
  const peak=check(a.advance(3000));
  assert.ok(peak.ready>7900);
  const final=a.advance(11000);
  assert.deepEqual(final,b.advance(14000));
  assert.equal(check(final).delivered,21000);
  assert.deepEqual(deliveryReport(final,1).issues,[]);
  assert.ok(deliveryReport(final,1).drainMs>=7900);
  const limited=setup(1,configure("outbox",{entries:3000})).advance(14000);
  assert.ok(limited.reasons["outbox/buffer-full"]>0);
  assert.equal(check(limited).remaining,0);
  assert.ok(deliveryReport(limited,1).issues.length);
});

test("slow workers require actual connected capacity",()=>{
  const nodes=[...spec.nodes,{type:"worker",id:"extra"}];
  const idle=setup(2,{nodes,edges:spec.edges}).advance(14000);
  assert.equal(idle.metrics.extra.received,0);
  assert.ok(check(idle).remaining>5000);
  const scaled=setup(2,{nodes,edges:[...spec.edges,["outbox","extra"]]}).advance(14000);
  assert.ok(scaled.metrics.extra.finished>0);
  assert.equal(check(scaled).delivered,12000);
  assert.deepEqual(deliveryReport(scaled,2).issues,[]);
});

test("worker outage retries interrupted work, suppresses duplicates and quarantines poison messages",()=>{
  const sim=setup(3);
  sim.setReceiverKey("message");
  const stopped=sim.advance(3050);
  assert.equal(stopped.metrics.sender.online,false);
  assert.ok(check(stopped).waiting>0);
  const restored=sim.advance(2000);
  assert.equal(restored.metrics.sender.online,true);
  const final=sim.advance(8950);
  const r=check(final);
  assert.equal(r.dead,12);
  assert.equal(r.delivered,11988);
  assert.equal(r.duplicateCount,12);
  assert.equal(r.attempts,final.successes+r.retrying);
  assert.ok(final.metrics.outbox.broker.letters.every(v=>v.attempts===3));
  assert.deepEqual(deliveryReport(final,3).issues,[]);
  const short=setup(3,configure("outbox",{maxAttempts:1})).advance(14000);
  assert.ok(check(short).dead>12);
  assert.ok(deliveryReport(short,3).issues.length);
});

test("removing an active worker returns leased tasks to the owning queue",()=>{
  const sim=setup();
  send(sim);
  sim.advance(1,false);
  sim.edit({nodes:spec.nodes.slice(0,3),edges:spec.edges.slice(0,2)});
  assert.equal(check(sim.snapshot()).waiting,1);
  assert.equal(check(sim.advance(250,false)).ready,1);
  sim.edit(spec);
  assert.equal(check(sim.advance(25,false)).delivered,1);
});

test("a second workflow can submit to the same queue and worker implementation",()=>{
  const sim=setup(0,{id:"thumbnail",requestTypes:["resize"],schedule:undefined,
    *workflow({key,value}){yield {action:"enqueue",target:"queue",key,value};return {ok:true,value:"scheduled"}}});
  const result=sim.send("events",{type:"resize",key:"image-1",value:"256px"});
  assert.equal(result.result.value,"scheduled");
  assert.equal(check(sim.advance(30,false)).delivered,1);
});

test("removing a queue accounts for its leased and waiting messages exactly once",()=>{
  const sim=setup();
  sim.advance(100);
  const before=check(sim.snapshot());
  assert.ok(before.active>0 && before.ready>0);
  sim.edit({nodes:spec.nodes.filter(n=>n.type!=="queue"),edges:[["events","api"]]});
  const after=check(sim.advance(100,false));
  assert.equal(after.remaining,0);
  assert.equal(after.dead,before.remaining);
  assert.equal(after.delivered,before.delivered);
});

test("lost replies produce real inbox copies until a stable key is used",()=>{
  for(const policy of ["none","attempt","message"]){
    const sim=setup(3);
    if(policy!=="none")sim.setReceiverKey(policy);
    const stats=sim.advance(14000);
    const r=deliveryReport(stats,3);
    const safe=policy==="message";
    assert.equal(stats.receiverKey,policy);
    assert.equal(r.duplicateDeliveries,safe?0:12);
    assert.equal(r.receipts,safe?11988:12000);
    assert.equal(r.duplicateCount,safe?12:0);
    assert.equal(r.example.id,"events-500");
    assert.ok(r.example.firstMs<r.example.retryMs);
    assert.equal(r.example.blocked,safe);
    assert.equal(r.issues.length===0,safe);
    const manual=setup(3);
    manual.setReceiverKey(policy);
    send(manual,"lost-ack");
    const inbox=manual.advance(1000,false).metrics.outbox.broker.inbox;
    assert.deepEqual(inbox.map(x=>x.key),safe?["sample"]:["sample","sample"]);
  }
});

test("guided retry replay isolates lost replies and shows the actual recipient decision",()=>{
  for(const policy of ["none","attempt","message"]){
    const sim=setup(4);
    sim.setReceiverKey(policy);
    const early=deliveryReport(sim.advance(600),4);
    assert.equal(early.example.retryId,undefined);
    const stats=sim.advance(13400);
    const r=deliveryReport(stats,4);
    assert.equal(stats.outageTarget,undefined);
    assert.equal(r.dead,0);
    assert.equal(r.delivered,12000);
    assert.equal(r.retrying,12);
    assert.equal(r.example.worker,"sender");
    assert.equal(r.example.retryWorker,"sender");
    assert.equal(r.example.id,early.example.id);
    assert.equal(r.example.attemptId,early.example.attemptId);
    assert.ok(r.example.retryId);
    assert.notEqual(r.example.attemptId,r.example.retryId);
    assert.equal(r.example.blocked,policy==="message");
    assert.equal(r.receipts,policy==="message"?12000:12012);
    assert.equal(r.issues.length===0,policy==="message");
  }
});
