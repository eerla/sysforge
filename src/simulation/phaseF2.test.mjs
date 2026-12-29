import test from "node:test";
import assert from "node:assert/strict";
import {draftKey,resolveVisit,scenarioKey,workspaceUrl} from "../components/learning/resume.ts";
import {course} from "../app/playground/url-shortener/course.ts";
import {path} from "../components/learning/path.ts";
import {diagnoseComponent,identified,predict,respondToTrial} from "../components/learning/diagnosis.ts";

const missions=course.missions.map(m=>m.id);
const saved={mission:"load",guided:false,profile:1};
test("resume keeps a sandbox workload, explicit learning links open guided missions",()=>{
  const visit=query=>resolveVisit(new URLSearchParams(query),missions,saved);
  assert.deepEqual(visit(""),{index:missions.indexOf("load"),guided:false,profile:1});
  assert.deepEqual(visit("mission=wire"),{index:0,guided:true,profile:0});
  assert.equal(visit("mission=load").guided,true);
  const url=new URL("https://example.org/playground?ref=path#canvas");
  assert.equal(workspaceUrl(url,saved),"/playground?ref=path&mission=load&mode=sandbox#canvas");
  assert.equal(workspaceUrl(new URL(workspaceUrl(url,saved),url),{...saved,guided:true}),"/playground?ref=path&mission=load#canvas");
});

test("component coaching follows the paused queue through recovery",()=>{
  const node={id:"db",type:"database"};
  const db={online:true,capacity:1000,backlog:39,peakQueue:39};
  const context={stage:missions.indexOf("load"),nodes:[node],edges:[],stats:{metrics:{db}}};
  const diagnosis={incident:{id:"db"},answer:"api"};
  const inspect=()=>course.coach(context,node,{diagnosis});
  assert.match(inspect().tip,/39 waiting/);
  diagnosis.answer="db";
  assert.match(inspect().tip,/outpace arrivals/);
  diagnosis.recovered=true;
  db.backlog=0;
  db.capacity=1500;
  assert.equal(inspect().metric,"0 waiting · 1,500/s");
  assert.match(inspect().tip,/drained/);
});


for(const [id,type] of Object.entries({
  notifications:"worker","rate-limiter":"limiter",pastebin:"object","web-crawler":"database"
})){
  test(id+" component selection requires evidence and never substitutes for a repair",()=>{
    const course=path.find(p=>p.id===id).course;
    const mission=course.missions.find(m=>m.trial);
    const rule=mission.trial;
    const node={id:"custom-instance",type};
    const start=predict(rule.prediction[0]);
    assert.equal(diagnoseComponent(start,rule,node),start);
    const wrong=diagnoseComponent({...start,evidence:"observed",passed:false,faultSeen:true},rule,{id:"source",type:"traffic"});
    assert.equal(identified(wrong,rule),false);
    const right=diagnoseComponent(wrong,rule,node);
    assert.equal(identified(right,rule),true);
    assert.equal(right.selectedNode,node.id);
    const progress={done:[],facts:{}};
    assert.deepEqual(respondToTrial(progress,mission.id,rule,right).done,[]);
    assert.deepEqual(respondToTrial(progress,mission.id,rule,{...right,passed:true}).done,[mission.id]);
  });
}

test("separate scenario layouts and draft pointers never alias",()=>{
  const keys=path.flatMap(p=>[draftKey(p.id),scenarioKey(p.id,"common"),scenarioKey(p.id,"other")]);
  assert.equal(new Set(keys).size,keys.length);
});
