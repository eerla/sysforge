import { test } from "node:test";
import assert from "node:assert/strict";
import { simulate } from "./shortLinks.ts";

test("a viral second with no cache, warm cache and a cold restart", () => {
  assert.equal(simulate(5000,4750,false,1000).waiting,4000);
  assert.equal(simulate(5000,4750,true,1000).reads,250);
  assert.equal(simulate(5000,4750,true,1000,true).reads,251);
  assert.equal(simulate(5000,0,true,1000).waiting,4000);
  assert.equal(simulate(5000,0,false,5000).waiting,0);
});

import { advance, emptyFlow } from "./shortLinks.ts";
test("adding a server moves the bottleneck, wiring both clears it without losing requests", () => {
  let flow = emptyFlow;
  function run(seconds, servers, wired) {
    for (let i=0;i<seconds*4;i++) {
      flow = advance(flow,2500,servers,wired,90,1000);
      assert.equal(flow.arrivals,flow.completed+flow.front+flow.db);
    }
  }
  run(2,1,[false,false,false]);
  assert.equal(flow.front,2000);
  assert.equal(flow.db,1000);
  run(4,2,[false,false,false]);
  assert.equal(flow.front,0);
  assert.equal(flow.db,9000);
  run(1,2,[true,false,false]);
  assert.ok(flow.db>9000);
  run(15,2,[true,true,false]);
  assert.equal(flow.db,0);
  assert.equal(flow.completed,flow.arrivals);
});
