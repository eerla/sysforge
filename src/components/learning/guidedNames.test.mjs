import test from "node:test";
import assert from "node:assert/strict";
import {guidedNames} from "./guidedNames.ts";

test("guided names count instances of each component independently",()=>{
  for(const lab of ["url-shortener","notifications","web-crawler","rate-limiter","pastebin"]){
    const names=guidedNames([{id:"App",type:"app"},{id:"Database",type:"database"}],lab);
    assert.equal(names.next("app"),"App 2");
    assert.equal(names.next("database"),"Database 2");
    assert.equal(names.next("balancer"),"Load balancer");
    assert.equal(names.next("cache"),"Cache");
    assert.equal(names.next("worker"),"Worker");
    assert.equal(names.next("traffic"),lab==="url-shortener"?"Visitors":"Traffic");
  }
});

test("legacy labels stay distinct without rewriting a saved graph or scenario roles",()=>{
  const nodes=[{id:"app2",type:"app"},{id:"App",type:"app"},{id:"app6",type:"app"},
    {id:"cache4",type:"cache"},{id:"frontier",type:"app"}];
  const snapshot=structuredClone(nodes);
  const names=guidedNames(nodes,"url-shortener");
  assert.equal(names.instruction("Connect app6 → cache4"),"Connect App 3 → Cache");
  assert.equal(names.display("app2"),"App 2");
  assert.equal(names.next("app"),"App 4");
  assert.equal(names.display("frontier"),"frontier");
  assert.deepEqual(nodes,snapshot);
});
