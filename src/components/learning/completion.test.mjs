import test from "node:test";
import assert from "node:assert/strict";
import {assess,chooseDesign,predictRun,startRun,interpretRun} from "./completion.ts";
import {initial} from "./course.ts";
import {path} from "./path.ts";
import {createSimulation} from "../../simulation/engine.ts";
import {components} from "../../simulation/components.ts";
import {urlShortener,notificationIntake,notifications,rateLimiter,distributedLimiter} from "../../simulation/challenges.ts";
import {pastebin} from "../../simulation/pastebin.ts";
import {crawler} from "../../simulation/crawler.ts";

const labs={
  "url-shortener":Array(9).fill([urlShortener,0,1000]),
  pastebin:[1,2,3].map(i=>[pastebin(i),0,1000]),
  "rate-limiter":[0,1,2,3].map(i=>[i===3?distributedLimiter:rateLimiter,i,6500]),
  notifications:[[notificationIntake,0,1000],...[0,1,2,4].map(i=>[notifications,i,14000])],
  "web-crawler":[1,2,3,4].map(i=>[crawler(i),0,6000])
};

for(const {id,course} of path)course.missions.forEach((m,stage)=>{
  const [spec,profile,ms]=labs[id][stage];
  function run(graph=spec,key){
    const sim=createSimulation(graph,components);
    sim.setWorkload(profile);
    if(key)sim.setReceiverKey(key);
    const c={...graph,stage,guided:true,stats:sim.snapshot()};
    const starter=assess(course,initial(),c);
    assert.deepEqual(starter.done,[]);
    return {...c,stats:sim.advance(ms),tick:true};
  }
  test(id+" / "+m.id+" cannot earn credit from Starter, blind traffic or Sandbox",()=>{
    const c=run();
    assert.deepEqual(assess(course,initial(),c).done,[]);
    const old={done:["prior"],facts:{}};
    assert.equal(assess(course,old,{...c,guided:false},undefined,true),old);
    if(!m.check)return;
    const prediction=predictRun(old,m,m.check.predictions[0]);
    assert.equal(assess(course,prediction,c).attempt.evidence,undefined);
    const blind=startRun(prediction,m);
    const choice={Fixed:"10",Bucket:"6",Rolling:"10",Discover:"docs.test/",Pace:"500",Retry:"2"}[m.id];
    if(choice){
      assert.equal(assess(course,blind,c).attempt.evidence,undefined);
      assert.equal(assess(course,chooseDesign(blind,m,choice),c).attempt.evidence,undefined);
    }
    const started=startRun(choice?chooseDesign(prediction,m,choice):prediction,m);
    const config=({Fixed:{limit:10},Rolling:{limit:10}})[m.id];
    const prepared=config?run({...spec,nodes:spec.nodes.map(n=>n.type==="limiter"?{...n,config}:n)}):c;
    let result=assess(course,started,prepared);
    if(m.id==="Recovery"){
      const repaired=run(spec,"message");
      assert.equal(assess(course,started,repaired).attempt.evidence,undefined);
      assert.equal(result.attempt.baseline,12);
      assert.equal(result.attempt.evidence,undefined);
      result=assess(course,startRun(result,m),run(spec,"attempt"));
      assert.equal(result.attempt.evidence,undefined);
      result=assess(course,startRun(result,m),repaired);
      assert.match(result.attempt.evidence,/from 12 to 0/);
    }
    const fix={Bucket:["quota",{burst:6}],Pace:["pace",{gapMs:500}],Retry:["jobs",{maxAttempts:2}]}[m.id];
    if(fix){
      assert.equal(result.attempt.evidence,undefined);
      const nodes=spec.nodes.map(n=>n.id===fix[0]?{...n,config:{...n.config,...fix[1]}}:n);
      result=assess(course,started,run({...spec,nodes}));
    }
    assert.ok(result.attempt.evidence);
    assert.deepEqual(result.done,["prior"]);
    const wrong=interpretRun(result,m,(m.check.correct+1)%m.check.answers.length);
    assert.deepEqual(wrong.done,["prior"]);
    assert.deepEqual(interpretRun(wrong,m,m.check.correct).done,["prior",m.id]);
    assert.deepEqual(interpretRun(started,m,m.check.correct).done,["prior"]);
  });
});

test("only the active URL mission earns credit from learner actions",()=>{
  const course=path.find(p=>p.id==="url-shortener").course;
  const sim=createSimulation(urlShortener,components);
  const c={...urlShortener,stage:0,guided:true,stats:sim.snapshot()};
  assert.deepEqual(assess(course,initial(),c,undefined,true).done,["wire"]);
  const request={type:"create",key:"new",value:"https://example.com"};
  const event={request,trace:sim.send("fans",request)};
  assert.deepEqual(assess(course,initial(),c,event).done,[]);
  const prior=assess(course,initial(),{...c,stage:1},event);
  const read={type:"redirect",key:"new"};
  const lookup={request:read,trace:sim.send("fans",read)};
  assert.deepEqual(assess(course,prior,{...c,stage:1},lookup).done,["link"]);
});

test("guided limits and crawler seeds must match the actual run",()=>{
  for(const [id,stage,wrong,right] of [
    ["rate-limiter",0,"5","10"],["rate-limiter",2,"15","10"],
    ["web-crawler",0,"blog.test/","docs.test/"]
  ]){
    const {course}=path.find(x=>x.id===id);
    const m=course.missions[stage];
    const rule=m.check.decision;
    const [spec,profile,ms]=labs[id][stage];
    const prediction=predictRun(initial(),m,m.check.predictions[0]);
    function run(choice,actual){
      const graph=rule.generate?{...spec,generate:rule.generate(actual)}:
        {...spec,nodes:spec.nodes.map(n=>n.type==="limiter"?{...n,config:{limit:Number(actual)}}:n)};
      const sim=createSimulation(graph,components);
      sim.setWorkload(profile);
      const context={...graph,stage,guided:true,tick:true,stats:sim.advance(ms)};
      const start=startRun(chooseDesign(prediction,m,choice),m);
      return assess(course,start,context).attempt;
    }
    assert.equal(run(wrong,wrong).evidence,undefined);
    assert.equal(run(wrong,right).evidence,undefined);
    assert.equal(run(right,wrong).evidence,undefined);
    assert.ok(run(right,right).evidence);
  }
});

test("a saved URL layout must identify a store reachable from visitors",()=>{
  const {course}=path.find(x=>x.id==="url-shortener");
  const graph={...urlShortener,nodes:[...urlShortener.nodes,{id:"unused",type:"app"},{id:"other",type:"database"}],
    edges:[...urlShortener.edges,["unused","other"]]};
  const c={...graph,stats:createSimulation(graph,components).snapshot(),stage:0,guided:true};
  assert.ok(course.hasPath(c));
  assert.equal(course.hasPath(c,"other"),false);
  assert.ok(course.hasPath(c,"db"));
  assert.deepEqual(assess(course,initial(),c).done,[]);
});
