import test from "node:test";
import assert from "node:assert/strict";
import {connections,experiments,forLab,forTopic,missionUrl} from "./conceptLinks.ts";
import {path} from "./path.ts";
import {resolveVisit} from "./resume.ts";

test("live experiment links open existing guided missions even from a sandbox draft",()=>{
  for(const item of connections){
    const lab=path.find(l=>l.id===item.lab);
    assert.ok(lab&&experiments.some(t=>t.id===item.topic));
    const url=new URL(missionUrl(item),"https://example.org");
    const ids=lab.course.missions.map(m=>m.id);
    const visit=resolveVisit(url.searchParams,ids,{guided:false,mission:ids[0],profile:0});
    assert.equal(visit.guided,true);
    assert.equal(ids[visit.index],item.mission);
  }
  for(const t of experiments)assert.ok(forTopic(t.id).length);
  for(const lab of path)assert.ok(forLab(lab.id).length);
  for(const m of path[0].course.missions)assert.ok(forLab(path[0].id,m.id).some(c=>!c.related));
});
