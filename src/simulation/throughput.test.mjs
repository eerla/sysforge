import test from "node:test";
import assert from "node:assert/strict";
import {trafficRun} from "./throughput.ts";

function advance(run,ticks){
  let frame;
  for(let i=0;i<ticks;i++){
    frame=run.tick();
    assert.equal(frame.arrivals,frame.successes+frame.failures+frame.active+frame.waiting);
  }
  return frame;
}

test("one click and a burst have the same first response but different waits",()=>{
  const settings={rate:800,delay:100};
  const one=advance(trafficRun("one",settings),5);
  assert.equal(one.completed,1);
  assert.equal(one.latency,100);
  const burst=advance(trafficRun("burst",settings),12);
  assert.equal(burst.completed,1000);
  assert.equal(burst.first,one.latency);
  assert.equal(burst.latest,1099);
  assert.equal(burst.latency,600);
  assert.ok(burst.done);
});

test("longer response time can coexist with the same throughput",()=>{
  const run=trafficRun("steady",{rate:800,delay:100});
  assert.equal(advance(run,20).completed,800);
  run.edit({rate:800,delay:600});
  const slow=advance(run,30);
  assert.equal(slow.completed,800);
  assert.equal(slow.latency,600);
});

test("a full queue rejects excess, needs spare capacity to drain, then recovers",()=>{
  const run=trafficRun("steady",{rate:1200,delay:100});
  const early=advance(run,10);
  assert.equal(early.waiting,200);
  assert.equal(early.failed,0);
  const full=advance(run,50);
  assert.equal(full.failed,200);
  assert.equal(full.completed,1000);
  run.edit({rate:1000,delay:100});
  assert.equal(advance(run,10).waiting,1000);
  run.edit({rate:800,delay:100});
  const recovered=advance(run,70);
  assert.equal(recovered.waiting,0);
  assert.equal(recovered.latency,100);
  assert.equal(recovered.history.length,12);
  run.edit({rate:0,delay:100});
  assert.equal(advance(run,20).completed,0);
});
