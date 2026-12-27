import test from "node:test";
import assert from "node:assert/strict";
import {pathStatus,total} from "../components/learning/path.ts";
import {estimate,cleanLayout,reachableApps,demandOf,benchmark} from "./planning.ts";
import {urlShortener,notifications,rateLimiter} from "./challenges.ts";
import {pastebin} from "./pastebin.ts";
import {crawler} from "./crawler.ts";

const graph=c=>({nodes:c.nodes,edges:c.edges,offline:[]});

test("learning path counts unique earned missions and resumes at the first missing one",()=>{
  assert.equal(total,25);
  const existing=pathStatus({"url-shortener":["wire","link","load","hit","fresh","share","survive"]});
  assert.equal(existing[0].count,7);
  assert.equal(existing[0].next.id,"replica");
  const entries=pathStatus({"url-shortener":["wire","wire","hit","unknown"],notifications:["Intake"]});
  assert.equal(entries[0].count,2);
  assert.equal(entries[0].href,"/playground/url-shortener?mission=link");
  assert.equal(entries[3].next.id,"Delivery");
  const all=Object.fromEntries(entries.map(p=>[p.id,p.course.missions.map(m=>m.id)]));
  assert.ok(pathStatus(all).every(p=>p.complete));
});

test("estimation uses daily units, reads, peak, headroom and upward rounding",()=>{
  assert.deepEqual(estimate(86400,99,2,100,75),{writes:1,reads:99,average:100,demand:200,effective:75,servers:3});
  assert.equal(estimate(10000000,100,1.5,1500,75).servers,16);
  assert.equal(estimate(0,1,1,1,50),undefined);
  assert.equal(estimate(1000,1,1,0,50),undefined);
  assert.equal(estimate(1000,1,1,10,101),undefined);
});

test("capacity excludes disconnected apps and paths through offline nodes",()=>{
  const l=graph(urlShortener);
  l.nodes=[...l.nodes,{id:"unused",type:"app"}];
  assert.deepEqual(reachableApps(l).map(n=>n.id),["api"]);
  assert.equal(reachableApps({...l,offline:["fans"]}).length,0);
});

test("clean comparisons exclude user data and replay exactly the same generator rates",()=>{
  const original=graph(urlShortener);
  const a=cleanLayout(original);
  assert.equal(a.nodes[2].seed,undefined);
  const b=cleanLayout(a);
  b.nodes[0].config.capacity=100;
  b.nodes.push({id:"hot",type:"cache"});
  b.edges.push(["api","hot"]);
  const x=benchmark(urlShortener,0,a,demandOf(a)).values;
  const y=benchmark(urlShortener,0,b,demandOf(a)).values;
  assert.equal(x.Submitted,2500);
  assert.equal(y.Submitted,x.Submitted);
  assert.ok(y["Database operations"]<x["Database operations"]);
  assert.equal(b.nodes[0].config.capacity,100);
  assert.equal(original.nodes[2].seed.gig7,"/summer-hall");
  assert.throws(()=>benchmark(urlShortener,0,b,[100,100]));
});

test("isolated comparisons respect workload-specific outcomes",()=>{
  const run=(c,i=0)=>benchmark(c,i,graph(c),demandOf(graph(c))).values;
  assert.equal(run(notifications,1)["Jobs finished"],21000);
  assert.equal(run(rateLimiter,2)["Intentional 429s"],30);
  assert.equal(run(rateLimiter,2)["Service failures"],0);
  assert.ok(run(pastebin(2))["Stored bytes"]>0);
  assert.equal(run(crawler(1))["Unique pages"],6);
  assert.ok(run(crawler(3))["Repeat fetches"]>0);
});

test("all homepage routes use the same stable course ID as their mission tracker",()=>{
  const entries=pathStatus({});
  assert.deepEqual(entries.map(p=>p.course.id),["url-shortener","pastebin","rate-limiter","notifications","web-crawler"]);
  for(const p of entries){
    const resume=pathStatus({[p.course.id]:[p.course.missions[0].id]}).find(row=>row.id===p.id);
    assert.equal(resume.count,1);
    assert.equal(resume.href,"/playground/"+p.course.id+"?mission="+p.course.missions[1].id);
  }
});
