import test from "node:test";
import assert from "node:assert/strict";
import {ARCHIVED_LAB_SLUGS, CASE_STUDIES, TRACKS, TOTAL_TOPICS, casePractice} from "../content/catalog.ts";
import {path} from "../components/learning/path.ts";
import {intermediatePath} from "../components/learning/intermediate.ts";
import {practiceByTopic,roadmapStatus,topicForMission} from "../components/learning/firstJourney.ts";
import {legacyLabDestination} from "../components/learning/legacyNavigation.ts";

test("old path bookmarks resolve to sections on the current Labs page",()=>{
  assert.equal(legacyLabDestination("#level-1"),"/practice#url-shortener");
  const targets=[...path.map(p=>p.id),"intermediate","cases","previews","archive"];
  for(const hash of [...levelsForTest(),"#cases","#intermediate","#previews","#archive"]){
    assert.ok(targets.includes(legacyLabDestination(hash).split("#")[1]));
  }
  assert.equal(legacyLabDestination("#unknown"),"/practice");
});

function levelsForTest(){
  return Array.from({length:6},(_,i)=>"#level-"+i);
}

test("every guided mission has one roadmap home and a valid return path",()=>{
  const remaining=new Set(Object.keys(practiceByTopic));
  const mapped=roadmapStatus({}).flat().flatMap(({id})=>
    (practiceByTopic[id]??[]).flatMap(([lab,ids])=>ids.map(m=>lab+"/"+m)));
  const expected=[];
  for(const {id,course} of [...path,...intermediatePath]){
    for(const mission of course?.missions??[]){
      expected.push(id+"/"+mission.id);
      remaining.delete(topicForMission(id,mission.id));
    }
  }
  assert.deepEqual(mapped.sort(),expected.sort());
  assert.equal(remaining.size,0);
});

test("cache practice continues across labs and previews never earn completion",()=>{
  const records={"url-shortener":["hit","fresh"]};
  assert.equal(roadmapStatus(records)[2][1].href,"/playground/pastebin?mission=Expire");
  records.pastebin=["Expire"];
  assert.ok(roadmapStatus(records)[2][1].done);
  assert.ok(roadmapStatus(records)[5].every(t=>!t.done && !t.href));
});

test("track outlines preserve the syllabus without legacy lab links",()=>{
  assert.equal(TOTAL_TOPICS,231);
  const database=TRACKS.find(track=>track.number===3);
  assert.equal(database.topics.length,22);
  assert.ok(database.topics.some(topic=>topic.title==="Consistent Hashing"));
  for(const topic of TRACKS.flatMap(track=>track.topics)){
    assert.ok(!("labSlug" in topic));
    assert.notEqual(topic.status,"live");
  }
  assert.ok(ARCHIVED_LAB_SLUGS.includes("consistent-hashing"));
});

test("case study practice links resolve only to guided courses",()=>{
  const guided=[...path,...intermediatePath].filter(item=>item.course?.missions.length);
  for(const item of CASE_STUDIES){
    const id=item.slug==="notification-system"?"notifications":item.slug;
    assert.equal(casePractice(item.slug),guided.some(c=>c.id===id)?"/playground/"+id:undefined);
  }
});
