import test from "node:test";
import assert from "node:assert/strict";
import {advanceFunnel,idleMs} from "./funnel.ts";

function session(prior=false){
  let state=null;
  return (action,time=100)=> {
    const next=advanceFunnel(state,action,time,prior);
    state=next.state;
    return next.events;
  };
}
const lab="url-shortener";
const opened={name:"lab_opened",lab,source:"demo"};
const started={name:"mission_started",lab,mission:"wire"};
const done={...started,name:"mission_completed"};
const names=events=>events.map(event=>event.name);

test("direct entry, refresh and a replay count one activation",()=>{
  const send=session();
  assert.deepEqual(names(send(opened)),["session_started","first_lab_opened","lab_opened"]);
  assert.deepEqual(send({...opened,source:"direct"}),[]);
  assert.deepEqual(names(send(started)),["first_mission_started","mission_started"]);
  assert.deepEqual(send(started),[]);
  const result=send(done);
  assert.deepEqual(names(result),["mission_completed","session_activated"]);
  assert.deepEqual(result[1].data,{lab,mission:"wire",cohort:"first",source:"demo"});
  assert.deepEqual(send(done),[]);
  assert.deepEqual(names(send({...done,mission:"link"})),["mission_completed"]);
});

test("demo, hints, sandbox and challenge cannot activate a session",()=>{
  const send=session();
  const events=[{name:"home_viewed"},{name:"demo_surge_clicked"},{name:"demo_recovered"},
    {name:"demo_cta_clicked"},opened,started,{...started,name:"hint_requested"},
    {...started,name:"solution_revealed"},{lab,name:"sandbox_entered"},{lab,name:"challenge_entered"}];
  for(const action of events){
    assert.ok(!names(send(action)).includes("session_activated"));
    assert.deepEqual(send(action),[]);
  }
});

test("another lab has its own source and mission but shares the session",()=>{
  const send=session();
  send(opened);send(started);send(done);
  assert.deepEqual(names(send({...opened,lab:"pastebin",source:"practice"})),["lab_opened"]);
  const result=send({...started,lab:"pastebin"});
  assert.equal(result[0].data.source,"practice");
  assert.deepEqual(names(send({...done,lab:"pastebin"})),["mission_completed"]);
});

test("inactivity resets session counts and existing progress excludes the first cohort",()=>{
  const send=session();
  assert.equal(send({name:"visit"})[0].data.cohort,"first");
  assert.deepEqual(send({name:"visit"},idleMs),[]);
  assert.equal(send({name:"visit"},2*idleMs)[0].data.cohort,"returning");
  assert.equal(session(true)({name:"visit"})[0].data.cohort,"returning");
});
