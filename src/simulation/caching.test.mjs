import test from "node:test";
import assert from "node:assert/strict";
import {createRun,initial,trafficPair,cacheFrames,winter,beach} from "./caching.ts";

test("replay exposes the saved copy only at the write, preserves history and returns to the visitor",()=>{
  const r=createRun({...initial,cache:true});
  const cold=r.open();
  const frames=cacheFrames(cold);
  assert.deepEqual(frames.map(f=>f.node),["visitors","api","cache","api","db","api","cache","api","visitors"]);
  assert.equal(frames[2].action,"miss");
  assert.equal(frames[5].copy.value,undefined);
  assert.equal(frames[6].copy.value,beach);
  const update=cacheFrames(r.updateDatabase(winter));
  assert.equal(update[1].db,beach);
  assert.equal(update[2].db,winter);
  assert.ok(update[2].stale);
  const stale=cacheFrames(r.open());
  assert.equal(stale.some(h=>h.node==="db"),false);
  assert.equal(stale[2].copy.value,beach);
  const cleared=cacheFrames(r.clearCache());
  assert.equal(cleared[1].copy.value,beach);
  assert.equal(cleared[2].copy.value,undefined);
  const before=r.snapshot().arrivals;
  assert.deepEqual(cacheFrames(cold),frames);
  assert.equal(r.snapshot().arrivals,before);
  assert.equal(r.view().destination,winter);
});

test("failed path travels from cache to app to visitor",()=>{
  const r=createRun({...initial,cache:true});
  r.setOnline(false);
  assert.deepEqual(cacheFrames(r.open()).filter(f=>f.error).map(f=>f.node),["cache","api","visitors"]);
});

function stepsOf(trace){
  return trace.steps.map(s=>[s.node,s.action].join(":"));
}

function count(trace,node,action){ return trace.steps.filter(s=>s.node===node && s.action===action).length; }

test("bypass reads the database every time, never the cache",()=>{
  const run=createRun();
  run.edit({...initial,cache:false});
  const a=run.open(); const b=run.open();
  assert.equal(count(a,"cache","get"),0);
  assert.equal(count(a,"db","get"),1);
  assert.equal(count(b,"cache","get"),0);
  assert.equal(count(b,"db","get"),1);
  assert.equal(a.result.value,"https://example.com/beach");
  assert.equal(b.result.value,"https://example.com/beach");
});

test("cold open misses the cache and fills it; warm open hits and skips the database",()=>{
  const run=createRun();
  run.edit({...initial,cache:true,ttlMs:5000});
  const cold=run.open();
  assert.equal(count(cold,"cache","miss"),1);
  assert.equal(count(cold,"db","get"),1);
  assert.equal(count(cold,"cache","stored"),1);
  assert.equal(cold.result.value,"https://example.com/beach");
  const warm=run.open();
  assert.equal(count(warm,"cache","hit"),1);
  assert.equal(count(warm,"db","get"),0);
  assert.equal(warm.result.value,"https://example.com/beach");
});

test("a database-only update leaves a stale cache hit until the copy is cleared",()=>{
  const run=createRun();
  run.edit({...initial,cache:true,ttlMs:5000});
  run.open(); // warm with https://example.com/beach
  run.updateDatabase("https://example.com/winter"); // database only
  const stale=run.open();
  assert.equal(count(stale,"cache","hit"),1);
  assert.equal(count(stale,"db","get"),0);
  assert.equal(stale.result.value,"https://example.com/beach"); // stale copy still answers
  run.clearCache();
  const fresh=run.open();
  assert.equal(count(fresh,"cache","miss"),1);
  assert.equal(count(fresh,"db","get"),1);
  assert.equal(fresh.result.value,"https://example.com/winter");
});

test("advancing past TTL expires the copy and forces a database fetch",()=>{
  const run=createRun();
  run.edit({...initial,cache:true,ttlMs:500});
  run.open(); // warm
  run.updateDatabase("https://example.com/winter");
  run.advance(600); // past the 500 ms TTL, no background traffic
  const after=run.open();
  assert.equal(count(after,"cache","miss"),1);
  assert.equal(count(after,"db","get"),1);
  assert.equal(after.result.value,"https://example.com/winter");
});

test("reset produces an identical first open",()=>{
  const one=createRun(); one.edit({...initial,cache:true,ttlMs:5000});
  const two=createRun(); two.edit({...initial,cache:true,ttlMs:5000});
  const a=one.open(); const b=two.open();
  assert.equal(a.result.value,b.result.value);
  assert.equal(stepsOf(a).join("|"),stepsOf(b).join("|"));
});

test("default starts empty and bypass preserves existing entries and expiry",()=>{
  const r=createRun();
  assert.equal(r.snapshot().arrivals,0);
  assert.equal(count(r.open(),"db","get"),1);
  r.edit({...initial,cache:true});
  r.open();
  r.edit({...initial,ttlMs:30000});
  r.advance(1000);
  assert.equal(r.view().copy.remainingMs,4000);
  assert.equal(count(r.open(),"db","get"),1);
  r.edit({...initial,cache:true,ttlMs:30000});
  assert.equal(count(r.open(),"cache","hit"),1);
  assert.equal(count(r.clearCache(),"cache","invalidated"),1);
  assert.equal(r.view().copy,undefined);
  r.open();
  assert.equal(r.view().copy.remainingMs,30000);
});

test("offline fails until explicitly bypassed or restored",()=>{
  const r=createRun({...initial,cache:true});
  r.open();
  r.setOnline(false);
  assert.equal(r.open().result.reason,"cache/offline");
  r.edit(initial);
  assert.equal(r.open().result.ok,true);
  r.setOnline(true);
  r.edit({...initial,cache:true});
  assert.equal(count(r.open(),"cache","miss"),1);
});

test("ten second comparison excludes warmup and manual visits",()=>{
  const manual=createRun();
  manual.open();
  const next=trafficPair();
  let frame;
  for(let i=0;i<10;i++)frame=next();
  assert.equal(frame.warm.hits,2000);
  assert.equal(frame.warm.lookups,0);
  assert.equal(frame.warm.replies,2000);
  assert.equal(frame.direct.hitRate,null);
  assert.equal(frame.direct.lookups,1500);
  assert.equal(frame.direct.errors,500);
  assert.equal(manual.snapshot().arrivals,1);
});
