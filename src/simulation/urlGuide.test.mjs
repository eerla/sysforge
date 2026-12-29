import test from "node:test";
import assert from "node:assert/strict";
import {createSimulation} from "./engine.ts";
import {components} from "./components.ts";
import {urlShortener} from "./challenges.ts";
import {initial} from "../components/learning/course.ts";
import {course} from "../app/playground/url-shortener/course.ts";

function session(starter){
  const graph=starter?structuredClone({nodes:urlShortener.nodes,edges:urlShortener.edges}):{nodes:[],edges:[]};
  const sim=createSimulation({...urlShortener,...graph},components);
  let progress=initial();
  function context(){return {...graph,stats:sim.snapshot()}}
  function step(mission){
    const source=graph.nodes.find(n=>n.type==="traffic");
    const task=course.nextTask({...context(),progress,mission,running:false,
      keys:source?sim.trafficKeys(source.id):[],copies:sim.copies});
    const a=task.action;
    if(a.next)return task;
    let event;
    if(a.request){
      const request={type:a.request,key:a.key,value:a.value,strategy:"invalidate"};
      const trace=sim.send(source.id,request);
      assert.ok(trace.result.ok,JSON.stringify([mission,a,trace.result]));
      event={trace,request};
    }else if(a.wait)sim.advance(a.wait,false);
    else if(a.online)sim.setOnline(a.online,a.value);
    else{
      if(a.add)graph.nodes.push({id:a.add+graph.nodes.length,type:a.add});
      else if(a.connect)graph.edges.push(a.connect);
      else if(a.disconnect)graph.edges=graph.edges.filter(([x,y])=>x!==a.disconnect[0]||y!==a.disconnect[1]);
      else if(a.scale){
        const root=graph.nodes.find(n=>n.id===a.scale);
        if(!root.pair){
          graph.nodes.push({id:"peer",type:"database"});
          for(const [from,to] of graph.edges)if(to===root.id)graph.edges.push([from,"peer"]);
        }
        root.pair={peer:"peer",mode:a.mode};
      }else assert.fail(task.title);
      sim.edit(graph);
    }
    progress=course.observe(progress,context(),event);
    return task;
  }
  return step;
}
const advanced=course.missions.slice(3).map(m=>m.id);
function finish(step,id){
  const actions=[];
  for(let i=0;i<24;i++){
    const task=step(id);
    if(task.action.next)return;
    actions.push(task.label);
  }
  assert.fail(id+" stuck at "+actions.join(", "));
}
test("a cache must exist and be wired before asking for a cache miss",()=>{
  const step=session(true);
  assert.equal(step("hit").action.add,"cache");
  assert.deepEqual(step("hit").action.connect,["api","cache3"]);
  assert.equal(step("hit").action.request,"redirect");
  assert.equal(step("hit").action.request,"redirect");
  assert.equal(step("hit").action.next,true);
});
for(const id of advanced)test("direct entry with no layout or records: "+id,()=>finish(session(false),id));
test("one starter design follows live guidance through caching, failover, replicas and shards",()=>{
  const step=session(true);
  for(const id of advanced)finish(step,id);
});
