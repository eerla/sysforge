import {test} from "node:test";
import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {concepts} from "../components/learning/layerA.ts";
import {baseline,routingDemo} from "./balancing.ts";

test("the five levels cover 20 ordered concepts with working live routes",()=>{
  assert.equal(concepts.length,5);
  const topics=concepts.flatMap(l=>l.topics);
  assert.equal(topics.length,20);
  topics.forEach(({id,requires,action},i)=>{
    assert.equal(i+1,id);
    for(const n of requires)assert.ok(n>0&&n<id);
    if(action && !["0A","0C"].includes(action))
      assert.ok(existsSync(new URL("../app/experiments/"+action+"/page.tsx",import.meta.url)));
  });
});

test("the example shows one real routing decision per step",()=>{
  const setup=baseline();
  const next=routingDemo(setup);
  assert.deepEqual(Array.from({length:4},next).map(d=>d.target),["S1","S2","S3","S1"]);
  const weighted=routingDemo({...setup,method:"weighted"});
  assert.deepEqual(Array.from({length:5},weighted).map(d=>d.target).sort(),["S1","S2","S2","S3","S3"]);
  const least=routingDemo({...setup,method:"least"});
  for(let i=1;i<=20;i++){
    const {number,target,open}=least();
    assert.equal(number,i);
    assert.equal(open[setup.servers.findIndex(n=>n.id===target)],Math.min(...open));
  }
  assert.equal(routingDemo({...setup,servers:setup.servers.map(n=>({...n,online:false}))})().target,"");
});
