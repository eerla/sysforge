import test from "node:test";
import assert from "node:assert/strict";
import {startTest,challengeLayout,briefs} from "./engineering.ts";
import {notifications,distributedLimiter} from "./challenges.ts";
import {pastebin} from "./pastebin.ts";
import {crawler} from "./crawler.ts";

function run(lab,c){
  const tick=startTest(lab,c);
  let r;
  for(let i=0;i<60&&!r?.done;i++)r=tick();
  assert.equal(r.stats.elapsedMs,briefs[lab].seconds*1000);
  assert.throws(tick,/finished/);
  return r;
}
const configs={
  "rate-limiter":[distributedLimiter,{counterA:{limit:8}}],
  notifications:[notifications,{sender:{capacity:4000}}],
  pastebin:[pastebin(3),{}],
  "web-crawler":[crawler(4),{pace:{gapMs:500},jobs:{maxAttempts:2}}]
};
for(const [lab,[base,edits]] of Object.entries(configs)){
  test(lab+" starter fails and a repaired design meets every goal",()=>{
    const original=JSON.stringify(base);
    const start=challengeLayout(lab,base);
    const first=run(lab,start);
    assert.equal(first.met,false,first.summary);
    const nodes=start.nodes.map(n=>({...n,config:{...n.config,...edits[n.id],...n.type==="traffic"?{capacity:0}:{}}}));
    const edges=lab==="pastebin"?base.edges:lab==="rate-limiter"?base.edges.map(([a,b])=>[a,b==="counterB"?"counterA":b]):base.edges;
    const design={...start,nodes,edges};
    const r=run(lab,design);
    assert.ok(r.met,r.summary+" "+r.tip);
    assert.equal(r.failed,0);
    assert.equal(JSON.stringify(base),original);
    assert.throws(()=>startTest(lab,{...design,nodes:nodes.filter(n=>n.type!=="traffic")}),/one traffic/);
    const extra={...design,nodes:[...nodes,{id:"idle",type:"app",config:{capacity:20000}}]};
    assert.equal(run(lab,extra).met,false);
  });
}
test("two local allowances cannot pass by halving each limit",()=>{
  const c=challengeLayout("rate-limiter",distributedLimiter);
  const r=run("rate-limiter",{...c,nodes:c.nodes.map(n=>n.type==="limiter"?{...n,config:{limit:4}}:n)});
  assert.equal(r.met,false);
});
