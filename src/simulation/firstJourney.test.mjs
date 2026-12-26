import test from "node:test";
import assert from "node:assert/strict";
import {journeyProgress,levels,traffic} from "../components/learning/firstJourney.ts";
import {resolveVisit,workspaceUrl} from "../components/learning/resume.ts";

test("six levels show 22 core modules and only four earn first journey progress",()=>{
  assert.equal(levels.length,6);
  assert.equal(levels.flatMap(level=>level.topics).length,22);
  assert.deepEqual(journeyProgress({foundations:["3B"]}),{completed:[],next:"0A"});
  const records={foundations:["0A"]};
  assert.equal(journeyProgress(records).next,"0B");
  records["url-shortener"]=["wire","wire","load"];
  assert.equal(journeyProgress(records).next,"0C");
  records.foundations.push("0C");
  assert.equal(journeyProgress(records).next,"1A");
  records["url-shortener"].push("link");
  assert.deepEqual(journeyProgress(records),{completed:["0A","0B","0C","1A"],next:undefined});
});
test("existing link progress survives out-of-order introduction",()=>{
  assert.equal(journeyProgress({"url-shortener":["link","wire"]}).next,"0A");
  const url=new URL("https://example.org/playground/url-shortener?journey=first&mission=wire");
  assert.equal(resolveVisit(url.searchParams,["wire","link"],{mission:"link",guided:false,profile:1}).guided,true);
  assert.equal(workspaceUrl(url,{guided:true,profile:0,mission:"link"}),"/playground/url-shortener?journey=first&mission=link");
});
test("one second of traffic conserves requests around saturation",()=>{
  for(const rate of [500,1000,1200,2000]){
    const result=traffic(rate);
    assert.equal(result.completed+result.waiting,rate);
    assert.equal(result.waiting,Math.max(0,rate-1000));
  }
});
