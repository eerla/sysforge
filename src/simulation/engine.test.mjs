import test from "node:test";
import assert from "node:assert/strict";
import { createSimulation } from "./engine.ts";
import { components } from "./components.ts";
import { challenges, distributedLimiter } from "./challenges.ts";

const links = challenges.get("url-shortener");
test("each registered component explains every configurable field",()=>{
  for(const [kind,{guide,defaults}] of Object.entries(components)){
    for(const field of ["purpose","without","scaling","tradeoff","example","experiment"])
      assert.ok(guide[field]?.trim(),kind+" needs "+field);
    assert.deepEqual(Object.keys(guide.settings).sort(),Object.keys(defaults).sort(),kind);
    for(const [setting,field] of Object.entries(guide.settings)){
      assert.ok(field.label.trim() && field.help.trim(),kind+"."+setting);
    }
  }
});
const run = spec => createSimulation(spec, components);
function cached(keys, config = {}) {
  return {
    ...links,
    nodes: [
      {id:"fans",type:"traffic",config:{capacity:10}},
      {id:"api",type:"app"},
      {id:"cache",type:"cache",config},
      {id:"db",type:"database",seed:{a:"/a",b:"/b",c:"/c"}},
    ],
    edges:[...links.edges,["api","cache"]],
    generate:i=>({type:"redirect",key:keys[i % keys.length]}),
  };
}
function conserved(s) {
  const work = Object.values(s.metrics).reduce((sum,n)=>sum+n.queued+n.inFlight,0);
  assert.equal(s.pending,work);
  assert.equal(s.arrivals,s.successes+s.failures+work);
}

test("registered challenge replays identically across clock increments",()=>{
  const a = run(links), b = run(links);
  assert.equal(a.snapshot().p95Ms,null);
  a.advance(333);
  const s = a.advance(667);
  assert.deepEqual(s,b.advance(1000));
  assert.equal(s.arrivals,500);
  assert.equal(s.p95Ms,16);
  assert.equal(s.throughput,s.successes);
  conserved(s);
  assert.equal(a.advance(30,false).successes,500);
});

test("create persists before redirect, isolated runs cannot read another run's writes",()=>{
  const spec = cached(["new"]);
  const sim = run({...spec,generate:i=>i===0 ? {type:"create",key:"new",value:"/concert"} : spec.generate(i)});
  sim.advance(100);
  assert.deepEqual(sim.advance(20,false).lastResult,{ok:true,value:"new"});
  sim.advance(100);
  assert.deepEqual(sim.advance(20,false).lastResult,{ok:true,value:"/concert"});
  const other = run(spec);
  other.advance(100);
  assert.equal(other.advance(20,false).reasons["unknown-link"],1);
});

test("cold misses fill the cache, expiry and LRU cause new database reads",()=>{
  function replay(keys,config) {
    const sim = run(cached(keys,config));
    sim.advance(keys.length*100);
    return sim.advance(25,false).metrics;
  }
  const warm = replay("aaa");
  assert.equal(warm.cache.hits,2);
  assert.equal(warm.db.received,1);
  assert.equal(replay("aaa",{ttlMs:40}).cache.misses,3);
  const lru = replay("abacb",{entries:2});
  assert.equal(lru.cache.hits,1);
  assert.equal(lru.cache.evictions,2);
});

const intake=challenges.get("notification-intake");

test("transfer exercise at 200/s distinguishes equal routing from total available capacity",()=>{
  const nodes=intake.nodes.map(n=>n.id==="events"?{...n,config:{capacity:200}}:n);
  const baseline=run({...intake,nodes}).advance(3000);
  assert.ok(baseline.reasons["one/overflow"]>0);
  assert.equal(baseline.metrics.two.rejected,0);
  assert.equal(baseline.metrics.inbox.rejected,0);
  const balanced=run({...intake,nodes:nodes.map(n=>n.id==="one"?{...n,config:{...n.config,capacity:100}}:n)});
  const single=run({...intake,nodes,edges:intake.edges.filter(([,to])=>to!=="one")});
  for(const sim of [balanced,single]){
    sim.advance(3000);
    const drained=sim.advance(100,false);
    assert.equal(drained.successes,600);
    assert.equal(drained.failures,0);
    conserved(drained);
  }
  single.setOnline("two",false);
  assert.ok(single.advance(500).reasons["router/no-healthy-target"]>0);
  balanced.setOnline("two",false);
  assert.ok(balanced.advance(500).successes>600);
});

test("intake accepts only stored messages and isolates sources, traces and challenge state",()=>{
  const sim=run(intake), other=run(links);
  const sent=sim.send("events",{type:"publish",key:"manual",value:"Hello"});
  assert.equal(sent.result.value,"accepted");
  const written=sent.steps.find(h=>h.action==="stored");
  assert.deepEqual(sim.contents("inbox",sent.steps[0].frame),[]);
  assert.equal(sim.contents("inbox",written.frame)[0].value,"Hello");
  assert.equal(sent.steps.at(-1).node,"events");
  assert.deepEqual(other.inspect("manual"),[]);
  assert.notEqual(intake.generate(0,"a",[]).key,intake.generate(0,"b",[]).key);
  sim.setOnline("inbox",false);
  const failed=sim.send("events",{type:"publish",key:"lost",value:"Test"});
  assert.equal(failed.result.reason,"inbox/offline");
  assert.equal(failed.steps.at(-1).action,"client-error");
  assert.deepEqual(sim.inspect("lost"),[]);
  assert.throws(()=>sim.send("events",{type:"redirect",key:"manual"}));
});

test("second challenge uses unchanged engine, distinct capacities and healthy round robin",()=>{
  const sim=run(intake);
  const s=sim.advance(1000);
  assert.equal(s.metrics.one.received,50);
  assert.equal(s.metrics.two.received,49);
  assert.equal(s.metrics.idle.received,0);
  assert.equal(s.metrics.one.utilization,1);
  assert.ok(s.metrics.two.utilization<0.3);
  assert.equal(s.lastResult.value,"accepted");
  sim.setOnline("one",false);
  const after=sim.advance(1000);
  assert.equal(after.metrics.two.received,149);
  assert.equal(after.metrics.one.received,50);
  sim.setOnline("two",false);
  assert.ok(sim.advance(100).reasons["router/no-healthy-target"]>0);
  sim.setOnline("two",true);
  const recovered=sim.advance(100);
  assert.ok(recovered.successes>after.successes);
  conserved(recovered);
});

test("bounded queue overflows then drains and latency includes waiting",()=>{
  const sim=run({...intake,edges:intake.edges.filter(([,to])=>to!=="two")});
  const overloaded=sim.advance(1000);
  assert.equal(overloaded.metrics.one.peakQueue,5);
  assert.ok(overloaded.reasons["one/overflow"]>0);
  assert.ok(overloaded.p95Ms>90);
  conserved(overloaded);
  const drained=sim.advance(300,false);
  assert.equal(drained.pending,0);
  conserved(drained);
});

test("failures interrupt in-flight work and cache restarts cold",()=>{
  const sim=run(cached("a"));
  sim.advance(210);
  sim.setOnline("cache",false);
  sim.setOnline("cache",true);
  assert.equal(sim.advance(96).metrics.cache.misses,2);
  sim.setOnline("db",false);
  const s=sim.advance(50,false);
  assert.equal(s.reasons["db/offline"],1);
  conserved(s);
});

test("conflicting wires identify the current route and leave it available for replacement",()=>{
  const sim=run(distributedLimiter);
  const {nodes,edges}=distributedLimiter;
  assert.throws(()=>sim.edit({nodes,edges:[...edges,["west","counterA"]]}),
    /west already uses counterB\. Disconnect west → counterB before connecting to counterA/);
  assert.throws(()=>sim.edit({nodes,edges:[...edges,["clients","east"]]}),
    /Disconnect clients → router before connecting to east/);
  assert.throws(()=>sim.edit({nodes,edges:[...edges,["west","counterB"]]}),
    /west is already connected to counterB/);
  sim.setWorkload(3);
  assert.equal(sim.advance(6500).checks.routes.length,2);
  sim.edit({nodes,edges:edges.map(([a,b])=>[a,a==="west"?"counterA":b])});
});

test("invalid edges are rejected, disconnected graphs report failures",()=>{
  for (const edge of [["api","absent"],["fans","db"],["fans","api"]]) {
    assert.throws(()=>run({...links,edges:[...links.edges,edge]}));
  }
  assert.throws(()=>run(cached("a",{ttlMs:0})));
  assert.throws(()=>run({...links,nodes:[...links.nodes,links.nodes[0]]}));
  const broken=run({...links,edges:[["fans","api"]]}).advance(100);
  assert.ok(broken.reasons["api/missing-database"]>0);
  conserved(broken);
});


test("30-second viral rush moves the bottleneck from app to database", t=>{
  function rush(count,cache) {
    const servers=Array.from({length:count},(_,i)=>"s"+i);
    const sim=run({...links,nodes:[
      {id:"fans",type:"traffic",config:{capacity:2500}},
      {id:"lb",type:"balancer"},
      ...servers.map(id=>({id,type:"app"})),
      {id:"cache",type:"cache"}, links.nodes.find(n=>n.id==="db")
    ],edges:[["fans","lb"],...servers.flatMap(id=>[
      ["lb",id],[id,"db"],...(cache?[[id,"cache"]]:[])
    ])]});
    const s=sim.advance(links.goals.durationMs);
    conserved(s);
    t.diagnostic(JSON.stringify({count,cache,arrivals:s.arrivals,successes:s.successes,
      failures:s.failures,pending:s.pending,p95:s.p95Ms,readsAndWrites:s.metrics.db.received}));
    return s;
  }
  const one=rush(1,false), two=rush(2,false), warm=rush(2,true);
  assert.ok(one.reasons["s0/overflow"]>0);
  assert.equal(two.metrics.s0.rejected,0);
  assert.ok(two.reasons["db/overflow"]>0);
  assert.ok(warm.metrics.cache.misses>0 && warm.metrics.cache.hits>0);
  assert.ok(warm.metrics.db.received < two.metrics.db.received/10);
  assert.ok(warm.successes/warm.arrivals >= links.goals.successFraction);
  assert.ok(warm.p95Ms <= links.goals.p95Ms);
});

test("live edits preserve backlog, ignore idle servers and route to newly connected instances",()=>{
  const spec={...intake,edges:intake.edges.filter(([,to])=>to!=="two")};
  const sim=run(spec);
  const before=sim.advance(500);
  assert.equal(before.metrics.two.received,0);
  assert.ok(before.metrics.one.queued>0);
  assert.throws(()=>sim.edit({...spec,edges:[...spec.edges,["events","inbox"]]}));
  assert.deepEqual(sim.snapshot(),before);
  const after=sim.edit(intake);
  assert.equal(after.pending,before.pending);
  assert.equal(after.metrics.one.queued,before.metrics.one.queued);
  const routed=sim.advance(200);
  assert.ok(routed.metrics.two.received>0);
  const deleted=sim.edit({...intake,nodes:intake.nodes.filter(n=>n.id!=="one"),
    edges:intake.edges.filter(edge=>!edge.includes("one"))});
  assert.ok(deleted.failures>routed.failures);
  conserved(deleted);
  conserved(sim.advance(500));
});

test("blank graph accepts live wiring, retains data and drains after capacity changes",()=>{
  const sim=run({...cached('a'),nodes:[],edges:[]});
  assert.equal(sim.advance(100).arrivals,0);
  const spec=cached("a");
  sim.edit(spec);
  sim.advance(300);
  const faster={...spec,nodes:spec.nodes.map(n=>n.type==="app"?{...n,config:{capacity:2500}}:n)};
  sim.edit(faster);
  const s=sim.advance(120);
  assert.equal(s.metrics.cache.hits,3);
  assert.equal(s.metrics.db.received,1);
  assert.equal(s.pending,0);
  conserved(s);
});


test("ordinary next-tick work is pending without showing a bottleneck",()=>{
  const s=run(links).advance(1000);
  assert.equal(s.metrics.api.queued,1);
  assert.equal(s.metrics.api.backlog,0);
  conserved(s);
});

test("manual trace follows actual cache misses, hits, stale records and invalidation",()=>{
  const sim=run(cached("a"));
  const key="manual";
  const send=(type,value)=>sim.send("fans",{type,key,value,strategy:"database"});
  const created=send("create","https://example.com/one");
  assert.deepEqual(created.result,{ok:true,value:key});
  assert.deepEqual(sim.inspect(key).map(r=>r.id),["db"]);
  assert.equal(send("create","https://example.com/two").result.reason,"db/duplicate-key");
  const first=send("redirect");
  assert.equal(first.result.value,"https://example.com/one");
  assert.deepEqual(first.steps.map(h=>h.node+"/"+h.action),[
    "fans/redirect","api/route","cache/get","cache/miss","api/reply","db/get",
    "db/hit","api/reply","cache/put","cache/stored","api/reply","fans/response","fans/success"
  ]);
  const second=send("redirect");
  assert.ok(second.elapsedMs<first.elapsedMs);
  assert.ok(!second.steps.some(h=>h.node==="db"));
  send("update","https://example.com/two");
  assert.equal(send("redirect").result.value,"https://example.com/one");
  send("invalidate");
  assert.equal(send("redirect").result.value,"https://example.com/two");
  assert.equal(sim.inspect(key).length,2);
  conserved(sim.snapshot());
});

test("manual requests honor wiring, hit different servers and report missing links",()=>{
  const sim=run({...links,nodes:intake.nodes,edges:intake.edges});
  const first=sim.send("events",{type:"create",key:"id",value:"https://example.com"});
  assert.ok(first.steps.some(h=>h.node==="one"));
  const second=sim.send("events",{type:"redirect",key:"id"});
  assert.ok(second.steps.some(h=>h.node==="two"));
  assert.equal(second.result.value,"https://example.com");
  assert.equal(sim.send("events",{type:"redirect",key:"none"}).result.reason,"unknown-link");
  sim.setOnline("inbox",false);
  assert.equal(sim.send("events",{type:"create",key:"bad",value:"x"}).result.reason,"inbox/offline");
  assert.equal(sim.inspect("bad").length,0);
  conserved(sim.snapshot());
});

test("a manual request can time out without leaking pending work",()=>{
  const sim=run({...links,nodes:links.nodes.map(n=>n.type==="app"?{...n,config:{capacity:0}}:n)});
  assert.equal(sim.send("fans",{type:"redirect",key:"gig7"}).result.reason,"timeout");
  assert.equal(sim.snapshot().pending,0);
  conserved(sim.snapshot());
});

test("changing workload does not reset the graph or reuse generated IDs",()=>{
  const spec={...links,nodes:[...links.nodes,{type:"cache",id:"hot"}],edges:[...links.edges,["api","hot"]]};
  const sim=run(spec);
  sim.advance(126);
  sim.setWorkload(2);
  const before=sim.advance(40,false);
  sim.advance(400);
  const tickets=sim.advance(40,false);
  assert.equal(tickets.metrics.hot.misses-before.metrics.hot.misses,100);
  assert.equal(tickets.metrics.hot.hits,before.metrics.hot.hits);
  sim.setWorkload(1);
  sim.advance(400);
  const mixed=sim.advance(40,false);
  assert.equal(mixed.metrics.hot.hits-tickets.metrics.hot.hits,100);
  sim.setWorkload(2);
  sim.advance(400);
  assert.equal(sim.advance(40,false).failures,0);
});


function replicatedCaches(shared=false) {
  const sim=run({...links,nodes:[...links.nodes,
    {id:"lb",type:"balancer"},{id:"peer",type:"app"},
    {id:"left",type:"cache",config:{ttlMs:500}},
    {id:"right",type:"cache",config:{ttlMs:1500}}],
    edges:[["fans","lb"],["lb","api"],["lb","peer"],["peer","db"],["api","db"],
      ["api","left"],["peer",shared?"left":"right"]]});
  const send=(type,strategy)=>sim.send("fans",{type,strategy,key:"gig7",value:"/new"});
  send("redirect");send("redirect");
  return {sim,send};
}

test("storage inspector keeps full historical contents across eviction and TTL expiry",()=>{
  const sim=run(cached(["a"],{entries:1,ttlMs:500}));
  const open=key=>sim.send("fans",{type:"redirect",key});
  open("a");
  const {steps}=open("b");
  const write=steps.find(h=>h.node==="cache" && h.action==="stored");
  sim.advance(600,false);
  assert.deepEqual(sim.contents("cache"),[]);
  assert.deepEqual(sim.contents("db").map(r=>[r.key,r.remainingMs]),[["a",null],["b",null],["c",null]]);
  assert.equal(sim.contents("cache",steps[0].frame)[0].key,"a");
  assert.deepEqual(sim.contents("cache",write.frame),[{key:"b",value:"/b",origin:"Sample",remainingMs:500}]);
});

test("empty storage warms up from successful traffic writes without a sample key",()=>{
  const sim=run({...links,nodes:links.nodes.map(n=>({...n,seed:undefined}))});
  assert.deepEqual(sim.contents("db"),[]);
  assert.deepEqual(sim.trafficKeys("fans"),[]);
  sim.advance(400);
  assert.equal(sim.advance(100,false).failures,0);
  assert.deepEqual(sim.trafficKeys("fans"),["fans-0"]);
  assert.ok(sim.contents("db").every(r=>r.key!=="gig7" && r.origin==="Traffic"));
});

test("standard loads rotate manual links, preserve cache provenance and drop deleted targets",()=>{
  for(const profile of [0,1]){
    const sim=run({...links,nodes:[...links.nodes,{type:"cache",id:"hot"}],edges:[...links.edges,["api","hot"]]});
    sim.setWorkload(profile);
    assert.deepEqual(sim.trafficKeys("fans"),["gig7"]);
    for(const key of ["winter","spring"]) sim.send("fans",{type:"create",key,value:"/"+key});
    assert.deepEqual(sim.trafficKeys("fans"),["winter","spring"]);
    sim.advance(300);
    sim.advance(100,false);
    assert.deepEqual(sim.contents("hot").map(r=>r.key).sort(),["spring","winter"]);
    assert.ok(sim.contents("hot").every(r=>r.origin==="You"));
    sim.send("fans",{type:"delete",key:"winter"});
    assert.deepEqual(sim.trafficKeys("fans"),["spring"]);
    sim.send("fans",{type:"delete",key:"spring"});
    assert.deepEqual(sim.trafficKeys("fans"),["gig7"]);
  }
});

test("default conditional update invalidates both caches with immutable intermediate frames",()=>{
  const {sim,send}=replicatedCaches();
  const {steps,result}=send("update");
  assert.ok(result.ok);
  assert.deepEqual(steps.filter(h=>h.from && h.kind==="database").map(h=>h.action),["update"]);
  const frames=steps.filter(h=>["stored","invalidated"].includes(h.action));
  const values=h=>h.storage.map(r=>r.value);
  assert.deepEqual(values(steps[0]),["/summer-hall","/summer-hall","/summer-hall"]);
  assert.deepEqual(values(frames[0]),["/new","/summer-hall","/summer-hall"]);
  assert.deepEqual(values(frames[1]),["/new",undefined,"/summer-hall"]);
  assert.deepEqual(values(frames[2]),["/new",undefined,undefined]);
  for(const hop of steps) for(const copy of hop.storage){
    const row=sim.contents(copy.id,hop.frame).find(r=>r.key==="gig7");
    assert.equal(row?.value,copy.value);
    assert.equal(row?.remainingMs??null,copy.remainingMs);
  }
  assert.equal(send("invalidate").steps.filter(h=>h.action==="absent").length,2);
  assert.deepEqual(sim.inspect("gig7").map(r=>r.id),["db"]);
  assert.equal(send("redirect").result.value,"/new");
  assert.equal(send("redirect").result.value,"/new");
  assert.deepEqual(values(frames[2]),["/new",undefined,undefined]);
  conserved(sim.snapshot());
});

test("refresh, database-only, TTL and delete follow the same graph",()=>{
  const {send,sim}=replicatedCaches();
  send("update","ttl");
  assert.equal(send("redirect").result.value,"/summer-hall");
  sim.advance(500,false);
  assert.deepEqual(sim.inspect("gig7").map(r=>r.id),["db","right"]);
  sim.advance(1000,false);
  assert.deepEqual(sim.inspect("gig7").map(r=>r.id),["db"]);
  send("update","refresh");
  assert.deepEqual(sim.inspect("gig7").map(r=>r.value),["/new","/new","/new"]);
  assert.equal(send("delete").result.ok,true);
  assert.equal(sim.inspect("gig7").length,0);
  assert.equal(send("redirect").result.reason,"unknown-link");
  assert.equal(send("update").result.reason,"db/missing-key");
  conserved(sim.snapshot());
});

test("shared cache is invalidated once and database-only retains stale copies",()=>{
  const {send}=replicatedCaches(true);
  send("update","database");
  assert.equal(send("redirect").result.value,"/summer-hall");
  assert.equal(send("invalidate").steps.filter(h=>h.action==="invalidated").length,1);
  assert.equal(send("redirect").result.value,"/new");
});

test("an offline first cache reports partial failure without skipping the healthy peer",()=>{
  const {sim,send}=replicatedCaches();
  sim.setOnline("left",false);
  const result=send("update");
  assert.deepEqual(result.result,{ok:false,reason:"left/offline"});
  assert.ok(result.steps.some(h=>h.node==="right"&&h.action==="invalidated"));
  assert.deepEqual(sim.inspect("gig7").map(r=>r.value),["/new"]);
  conserved(sim.snapshot());
});

import { explainFailure } from "../app/playground/url-shortener/explainFailure.ts";

test("failed requests return along the actual ingress path with client status",()=>{
  const sim=run({...links,nodes:[...links.nodes,{id:"lb",type:"balancer"},{id:"hot",type:"cache"}],
    edges:[["fans","lb"],["lb","api"],["api","db"],["api","hot"]]});
  for(const [type,key,status] of [["redirect","missing","404"],["update","missing","404"],["create","gig7","409"],["delete","missing","404"]]){
    const trace=sim.send("fans",{type,key,value:"/new"});
    const back=trace.steps.filter(h=>h.action==="error-return");
    assert.deepEqual(back.map(h=>[h.from,h.node]),[["db","api"],["api","lb"],["lb","fans"]]);
    assert.ok(back.every(h=>h.failure===trace.result.reason));
    assert.equal(trace.steps.at(-1).node,"fans");
    assert.equal(trace.steps.at(-1).action,"client-error");
    assert.ok(explainFailure(trace,trace.result.reason).status.startsWith(status));
    assert.equal(sim.snapshot().pending,0);
  }
  sim.setOnline("db",false);
  const offline=sim.send("fans",{type:"redirect",key:"gig7"});
  assert.equal(explainFailure(offline,offline.result.reason).status,"503 Service Unavailable");
  sim.setOnline("api",false);
  const unavailable=sim.send("fans",{type:"redirect",key:"gig7"});
  assert.deepEqual(unavailable.steps.filter(h=>h.action==="error-return").map(h=>h.from),["lb"]);
  assert.equal(explainFailure(unavailable,unavailable.result.reason).status,"503 Service Unavailable");
  assert.equal(sim.snapshot().failures,6);
  conserved(sim.snapshot());
});

test("distinguish a gateway waiting for storage from an unreachable service",()=>{
  const slow=run({...links,nodes:links.nodes.map(n=>n.type==="database"?{...n,config:{capacity:0}}:n)});
  const timeout=slow.send("fans",{type:"redirect",key:"gig7"});
  assert.equal(explainFailure(timeout,timeout.result.reason).status,"504 Gateway Timeout");
  assert.equal(timeout.steps.at(-1).ms,10000);
  slow.setOnline("api",false);
  const down=slow.send("fans",{type:"redirect",key:"gig7"});
  assert.equal(explainFailure(down,down.result.reason).status,"No HTTP response");
  const broken=run({...links,edges:[]}).send("fans",{type:"create",key:"x",value:"/ok"});
  assert.equal(explainFailure(broken,broken.result.reason).status,"No HTTP response");
  assert.equal(broken.steps.at(-1).node,"fans");
  conserved(slow.snapshot());
});
