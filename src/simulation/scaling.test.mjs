import test from "node:test";
import assert from "node:assert/strict";
import {live,measure,preset} from "./scaling.ts";

test("overload persists through edits, then drains with headroom",()=>{
  const sim=live(preset(),2000);
  const second=()=>Array.from({length:4},()=>sim.tick()).at(-1);
  assert.ok(second().waiting>=1490);
  sim.edit(preset(1,8),2000);
  assert.ok(second().waiting>=1490);
  sim.edit(preset(1,16),2000);
  assert.equal(second().waiting,0);
  assert.equal(second().completed,2000);
});
test("idle servers need routing, failures redistribute traffic",()=>{
  const d=preset(2);
  d.servers[1].connected=false;
  const sim=live(d,800);
  assert.equal(sim.tick().metrics.S2.received,0);
  d.servers[1].connected=true;
  sim.edit(d,800);
  const before=sim.tick().metrics.S2.received;
  assert.ok(before>90);
  d.servers[0].online=false;
  sim.edit(d,800);
  assert.ok(sim.tick().metrics.S2.received-before>=199);
  d.lb.online=false;
  sim.edit(d,800);
  assert.ok(sim.tick().failed>=190);
});
test("fresh tests enforce budget, spike recovery, failure and balancer capacity",()=>{
  for(const d of [preset(1,8),preset(4)]) {
    assert.ok(measure(d,"budget").pass);
    assert.ok(!measure(d,"outage").pass);
    assert.ok(!measure(d,"spike").pass);
  }
  const d=preset(5);
  assert.ok(measure(d,"outage").pass);
  assert.ok(measure(d,"spike").pass);
  assert.ok(!measure(d,"budget").pass);
  d.lb.capacity=1000;
  assert.ok(!measure(d,"steady").pass);
});
