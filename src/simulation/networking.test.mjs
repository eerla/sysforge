import test from "node:test";
import assert from "node:assert/strict";
import {traceVisit,visitSteps} from "./networking.ts";

test("repeat visits skip only reusable setup and still request the selected resource",()=>{
  for(const code of ["summer","missing"]){
    const fresh=traceVisit(code,"none");
    assert.deepEqual(visitSteps(code,"none","fresh"),fresh);
    assert.deepEqual(visitSteps(code,"none","address"),fresh.slice(2));
    assert.deepEqual(visitSteps(code,"none","connection"),fresh.slice(4));
  }
  for(const fault of ["dns","offline","certificate","app"])
    assert.deepEqual(visitSteps("summer",fault,"connection"),traceVisit("summer",fault));
});

test("a browser asks DNS about the host and sends the path only over HTTPS",()=>{
  const a=traceVisit("summer","none"),b=traceVisit("winter","none");
  assert.deepEqual(a.slice(0,4),b.slice(0,4));
  assert.deepEqual(a.map(h=>h.direction),["lookup","answer","handshake","handshake","send","return"]);
  assert.equal(a[4].detail,"GET /summer");
  assert.equal(a.at(-1).status,302);
  assert.notEqual(a.at(-1).detail,b.at(-1).detail);
});
test("address, connection and certificate failures stop before HTTP",()=>{
  for(const [stage,fault] of ["dns","offline","certificate"].entries()){
    const hops=traceVisit("missing",fault);
    assert.equal(hops.at(-1).stage,stage);
    assert.ok(hops.at(-1).failed);
    assert.ok(hops.every(h=>!h.status&&h.direction!=="send"));
  }
});
test("missing codes and application failures return distinct HTTP responses",()=>{
  for(const [code,fault,status] of [["missing","none",404],["constructor","none",404],["summer","app",500],["missing","app",500]]){
    const hops=traceVisit(code,fault);
    assert.equal(hops.at(-2).direction,"send");
    assert.equal(hops.at(-1).direction,"return");
    assert.equal(hops.at(-1).status,status);
  }
  assert.equal(traceVisit("summer","none").at(-1).status,302);
});
