import test from "node:test";
import assert from "node:assert/strict";
import {preset} from "./scaling.ts";
import {pairedRun,readSaved} from "./scalingPair.ts";

test("same outage tick, independent queues, original designs unaffected",()=>{
  const left=preset(1,8),right=preset(4);
  const run=pairedRun(left,right,"failure");
  assert.deepEqual(run.view().sides.map(s=>s.frame.completed),[2000,2000]);
  const first=run.tick();
  assert.deepEqual(first.sides.map(s=>s.design.servers.filter(n=>n.online).length),[0,3]);
  for(let i=1;i<48;i++) run.tick();
  const [a,b]=run.view().sides;
  assert.equal(a.frame.completed,0);
  assert.equal(b.frame.completed,1500);
  assert.ok(a.failed>=24000);
  assert.ok(b.frame.waiting>0);
  assert.ok(left.servers[0].online&&right.servers[0].online);
});
test("both see the same spike, equal designs stay identical",()=>{
  const run=pairedRun(preset(5),preset(5),"spike");
  for(let i=1;i<=48;i++){
    const {sides,rate}=run.tick();
    assert.equal(rate,i<=8?4000:2000);
    assert.deepEqual(sides[0].frame,sides[1].frame);
    if(i===8) assert.ok(sides[0].frame.waiting>2900);
  }
  assert.ok(run.view().sides[0].frame.waiting<10);
});
test("saved designs restore connections and health, ignoring invalid entries",()=>{
  const d=preset(3);
  d.servers[0].online=false;
  d.servers[2].connected=false;
  assert.deepEqual(readSaved(JSON.stringify([d,null,{servers:[]}])),[d]);
});
