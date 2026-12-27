import test from "node:test";
import assert from "node:assert/strict";
import {baseline,balancing} from "./balancing.ts";

function advance(run,seconds=2){
  for(let i=0;i<seconds*4;i++) run.tick();
  return run.view();
}
test("round robin overloads a smaller server, weights drain its existing backlog",()=>{
  const setup=baseline(),run=balancing(setup);
  const a=advance(run);
  assert.deepEqual(a.received,{S1:600,S2:600,S3:600});
  assert.ok(a.metrics.S1.backlog>=300);
  const b=run.edit({...setup,method:"weighted"});
  assert.equal(b.settling,true);
  assert.equal(b.waiting,a.waiting);
  const c=advance(run,4);
  assert.equal(c.settling,false);
  assert.deepEqual(c.received,{S1:360,S2:720,S3:720});
  assert.ok(c.waiting<5);
  assert.equal(c.completed,1800);
});
test("least connections steers new traffic away from slow responses",()=>{
  const setup=baseline();
  setup.rate=900;
  setup.servers[1].delayMs=80;
  const run=balancing(setup);
  assert.equal(advance(run).received.S2,300);
  run.edit({...setup,method:"least"});
  const frame=advance(run);
  assert.ok(frame.received.S2<frame.received.S1);
  assert.equal(frame.completed,900);
});
for(const method of ["round","least","weighted"]){
  test(method+" skips failures and restores routes",()=>{
    const setup={...baseline(),method};
    const run=balancing(setup);
    run.edit({...setup,servers:setup.servers.map(n=>({...n,online:n.id!=="S1"}))});
    assert.equal(advance(run).received.S1,0);
    run.edit({...setup,servers:setup.servers.map(n=>({...n,online:false}))});
    assert.equal(advance(run).failed,1800);
    run.edit(setup);
    assert.ok(advance(run).received.S1>0);
  });
}
