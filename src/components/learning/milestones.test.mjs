import test from "node:test";
import assert from "node:assert/strict";
import {missionGroups} from "./milestones.ts";
import {path} from "./path.ts";

test("URL milestones preserve the guided mission order and navigation indices",()=>{
  const [url,...other]=path;
  const groups=missionGroups(url.course);
  assert.deepEqual(groups.map(g=>g.missions.map(m=>m.id)),[
    ["wire","link","load"],["hit","fresh","share"],["survive","replica","shard"]
  ]);
  assert.deepEqual(groups.flatMap(g=>g.missions),url.course.missions);
  for(const group of groups)group.missions.forEach((m,j)=>assert.equal(url.course.missions[group.start+j],m));
  for(const {course} of other){
    assert.deepEqual(missionGroups(course),[{title:"Guided missions",start:0,missions:course.missions}]);
  }
});
