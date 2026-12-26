import test from "node:test";
import assert from "node:assert/strict";
import {createRun,initial,limit} from "./bottlenecks.ts";

function advance(run,seconds){
  let f;
  for(let i=0;i<seconds;i++) f=run.tick();
  return f;
}

test("the wrong upgrade leaves the app bottleneck and rejected clicks unchanged",()=>{
  const r=createRun();
  const base=r.tick();
  assert.equal(base.replies,800);
  assert.equal(base.latency,100);
  r.edit({...initial,rate:2000});
  const overloaded=advance(r,5);
  assert.equal(overloaded.app.waiting,limit);
  assert.equal(overloaded.errors,1000);
  r.edit({...initial,rate:2000,db:2500});
  const wrong=advance(r,3);
  assert.equal(wrong.replies,overloaded.replies);
  assert.equal(wrong.errors,overloaded.errors);
  assert.equal(wrong.db.waiting,0);
});

test("upgrading the app shifts the line to storage, then spare capacity drains old work",()=>{
  const r=createRun();
  r.edit({...initial,rate:2000});
  advance(r,4);
  r.edit({rate:2000,app:2500,db:1500});
  const next=r.tick();
  assert.ok(next.app.waiting>0 && next.db.waiting>0);
  const db=advance(r,8);
  assert.equal(db.replies,1500);
  assert.equal(db.db.rejected,500);
  assert.equal(db.app.waiting,0);
  r.edit({rate:2000,app:2500,db:2500});
  assert.ok(r.tick().replies>2000);
  const fixed=advance(r,8);
  assert.equal(fixed.errors+fixed.db.waiting+fixed.app.waiting,0);
  assert.equal(fixed.replies,2000);
  assert.equal(fixed.latency,100);
});

test("at 1200 only the app needs more capacity",()=>{
  const r=createRun();
  r.edit({...initial,rate:1200});
  assert.equal(r.tick().app.waiting,200);
  r.edit({...initial,rate:1200,app:2500});
  const f=advance(r,3);
  assert.equal(f.replies,1200);
  assert.equal(f.latency,100);
});
