import test from "node:test";
import assert from "node:assert/strict";
import {burst,createReplication} from "./replication.ts";

test("read traffic shares capacity without losing work",()=>{
  const full=burst(1600),half=burst(800);
  assert.equal(full.arrivals,half.arrivals*2);
  assert.ok(full.waiting>500);
  assert.equal(half.waiting,0);
  assert.ok(half.successes*2>full.successes);
  assert.equal(full.successes+full.pending+full.failures,1600);
});
test("a delayed read succeeds with the old answer until second three",()=>{
  const lab=createReplication();
  lab.add();
  const write=lab.write(3);
  assert.equal(lab.read("primary").at(-1).answer,"/mountains");
  const old=lab.read("replica").at(-1);
  assert.equal(old.answer,"/beach");
  assert.ok(old.stale);
  lab.advance();
  lab.advance();
  assert.ok(lab.read("replica").at(-1).stale);
  lab.advance();
  const fresh=lab.read("replica").at(-1);
  assert.equal(fresh.answer,"/mountains");
  assert.equal(fresh.stale,false);
  assert.deepEqual(fresh.reads,{primary:1,replica:3});
  assert.equal(write[1].pending.length,1);
  assert.equal(write[0].primary.value,"/beach");
});
test("snapshot, immediate replication and ordered updates",()=>{
  const lab=createReplication();
  lab.write(3);
  assert.equal(lab.add().at(-1).replica.value,"/mountains");
  assert.equal(lab.write(0).at(-1).replica.version,3);
  lab.write(3);
  lab.advance();
  lab.write(0);
  lab.advance();
  assert.deepEqual(lab.advance().map(f=>f.replica.version),[3,4,5]);
});

test("automatic reads take turns independently of forced reads and playback",()=>{
  const lab=createReplication();
  lab.add();
  const saved=lab.write(3).at(-1);
  assert.equal(saved.receipt.confirmed,true);
  assert.equal(saved.receipt.waitMs,0);
  const first=lab.open(true);
  assert.equal(first.at(-1).answer,"/mountains");
  lab.read("primary");
  assert.equal(lab.open(false).at(-1).stale,false);
  assert.equal(lab.open(true).at(-1).stale,true);
  assert.deepEqual(first.at(-1).reads,{primary:1,replica:0});
  assert.ok(burst(800).utilization<burst(1600).utilization);
});

test("waiting adds the copy delay to acknowledgement and preserves replay snapshots",()=>{
  const lab=createReplication();
  lab.add();
  const save=lab.write(3,true).at(-1);
  assert.equal(save.receipt.confirmed,false);
  assert.throws(()=>lab.write(3,true));
  assert.ok(lab.read("replica").at(-1).stale);
  for(const left of [2,1]){
    const step=lab.advance().at(-1);
    assert.equal(step.pending[0].due-step.now,left);
    assert.equal(step.receipt.confirmed,false);
  }
  const done=lab.advance().at(-1);
  assert.equal(done.receipt.confirmed,true);
  assert.equal(done.receipt.waitMs,3000);
  assert.ok(done.receipt.primaryMs>0&&done.receipt.primaryMs<100);
  assert.equal(done.replica.version,done.primary.version);
  assert.equal(save.receipt.confirmed,false);
  assert.equal(lab.write(0,true).at(-1).receipt.waitMs,0);
});
