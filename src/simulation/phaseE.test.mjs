import test from "node:test";
import assert from "node:assert/strict";
import {createSimulation} from "./engine.ts";
import {components} from "./components.ts";
import {initial} from "../components/learning/course.ts";
import {predict,respondToTrial} from "../components/learning/diagnosis.ts";
import {learning as paste} from "../app/playground/pastebin/learning.ts";
import {learning as mail} from "../app/playground/notifications/learning.ts";
import {learning as rate} from "../app/playground/rate-limiter/learning.ts";
import {learning as crawl} from "../app/playground/web-crawler/learning.ts";
import {notifications,distributedLimiter} from "./challenges.ts";
import {crawler} from "./crawler.ts";
import {pastebin} from "./pastebin.ts";

function attempt(course,stage,spec,profile=0){
  const {id,trial}=course.missions[stage];
  let p=initial(),sim;
  function reset(){
    sim=createSimulation(spec,components);
    sim.setWorkload(profile);
    p={...initial(),diagnosis:p.diagnosis};
  }
  reset();
  function observe(event){
    p=course.observe(p,{...spec,stage,stats:sim.snapshot(),guided:true,tick:!event},event);
    return p;
  }
  return {
    predict(){p.diagnosis=predict(trial.prediction[0])},
    answer(correct){
      const answer=trial.choices[correct?trial.correct:(trial.correct+1)%trial.choices.length];
      p=respondToTrial(p,id,trial,{...p.diagnosis,answer});
      return p;
    },
    send(request){return observe({request,trace:sim.send(spec.nodes[0].id,request)})},
    run(ms){reset();sim.advance(ms);return observe()},
    edit(){sim.edit(spec)}
  };
}

for(const [course,index,challenge,profile,ms,repair] of [
  [mail,3,notifications,2,14000,s=>s.nodes.find(n=>n.type==="worker").config={capacity:4000}],
  [rate,3,distributedLimiter,3,6500,s=>s.edges.find(([,b])=>b==="counterB")[1]="counterA"],
  [crawl,2,crawler(3),0,6000,s=>s.edges.push(["frontier","seen"])]
]){
  test(course.id+" needs prediction, diagnosis and measured service",()=>{
    const spec={...challenge,nodes:structuredClone(challenge.nodes),edges:structuredClone(challenge.edges)};
    const a=attempt(course,index,spec,profile);
    assert.equal(a.run(ms).diagnosis,undefined);
    a.predict();
    assert.equal(a.run(ms-100).diagnosis.evidence,undefined);
    const failed=a.run(ms);
    assert.ok(failed.diagnosis.evidence);
    assert.equal(failed.diagnosis.passed,false);
    assert.deepEqual(a.answer(false).done,[]);
    assert.deepEqual(a.answer(true).done,[]);
    assert.deepEqual(a.run(ms).done,[]);
    repair(spec);
    const pass=a.run(ms);
    assert.deepEqual(pass.done,[course.missions[index].id]);
    assert.equal(pass.diagnosis.evidence,failed.diagnosis.evidence);
    assert.notEqual(pass.diagnosis.latest,pass.diagnosis.evidence);
    const ready=attempt(course,index,spec,profile);
    ready.predict();
    assert.deepEqual(ready.run(ms).done,[]);
    assert.deepEqual(ready.answer(false).done,[]);
    assert.deepEqual(ready.answer(true).done,course===mail?pass.done:[]);
  });
}

test("small read, oversized write, repair and same-ID lookup require actual storage operations",()=>{
  const large={type:"create",value:"sample",bytes:52428800,key:"dump"};
  const a=attempt(paste,0,pastebin(1));
  a.send({...large,key:"note",bytes:100});
  assert.deepEqual(a.send({type:"open",key:"note"}).done,[]);
  assert.deepEqual(a.send(large).done,["Save"]);
  const spec=pastebin(2);
  const wire=paste.missions[1].trial.disconnect;
  spec.edges=spec.edges.filter(([a,b])=>a!==wire[0]||b!==wire[1]);
  const b=attempt(paste,1,spec);
  b.predict();
  assert.match(b.send(large).diagnosis.evidence,/no storage destination/);
  assert.deepEqual(b.answer(true).done,[]);
  spec.edges.push(wire);
  b.edit();
  assert.deepEqual(b.send(large).done,[]);
  assert.deepEqual(b.send({type:"open",key:"other"}).done,[]);
  assert.deepEqual(b.send({type:"open",key:"dump"}).done,["Split"]);
});
