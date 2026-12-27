import test from "node:test";
import assert from "node:assert/strict";
import {budgetStatus,provisionedUnits,nodeUnits} from "./costs.ts";
import {components} from "./components.ts";
import {urlShortener} from "./challenges.ts";
import {benchmark} from "./planning.ts";
import {createSimulation} from "./engine.ts";
import {startIncident} from "./incidents.ts";

test("cost is based on provisioned capacity, including offline and idle nodes",()=>{
  assert.equal(provisionedUnits(urlShortener.nodes,components),2);
  assert.equal(nodeUnits({type:"traffic",config:{capacity:20000}},components),0);
  assert.equal(nodeUnits({type:"app",config:{capacity:0}},components),1);
  assert.equal(nodeUnits({type:"app",config:{capacity:2250}},components),1.5);
  for(const mode of ["replica","shard"]){
    const nodes=urlShortener.nodes.map(n=>n.type==="database"?{...n,pair:{mode,peer:"second"}}:n);
    nodes.push({id:"second",type:"database",config:{capacity:2000}});
    const layout={nodes,edges:[...urlShortener.edges,["api","second"]],offline:["second"]};
    assert.equal(benchmark(urlShortener,0,layout,[500]).values["Cost (units)"],4);
  }
});

test("budgets are optional and equality passes",()=>{
  assert.equal(budgetStatus(2),undefined);
  assert.deepEqual(budgetStatus(2,2),{limit:2,balance:0,within:true});
  assert.equal(budgetStatus(3.25,3).balance,-0.25);
  for(const invalid of [0,-1,NaN,Infinity])assert.throws(()=>budgetStatus(1,invalid));
});

test("an otherwise healthy outage recovery must meet the selected budget",()=>{
  const graph={...urlShortener,nodes:[...urlShortener.nodes,{id:"spare",type:"app"},{id:"lb",type:"balancer"}],
    edges:[["fans","lb"],["lb","api"],["lb","spare"],["api","db"],["spare","db"]]};
  for(const limit of [3,4]){
    const tick=startIncident(createSimulation,graph,components,0,"api",limit);
    const result=Array.from({length:30},tick).at(-1);
    assert.equal(result.performanceMet,true);
    assert.equal(result.cost,4);
    assert.equal(result.met,limit===4);
    assert.equal(result.budget.limit,limit);
  }
});
