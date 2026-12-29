import test from "node:test";
import assert from "node:assert/strict";
import {captureBatch,ingestion} from "./posthog.ts";
import {advanceFunnel} from "./funnel.ts";

test("custom analytics requires a project token and an allowed region",()=>{
  assert.equal(ingestion(),undefined);
  assert.equal(ingestion("personal"),undefined);
  assert.equal(ingestion("phc_test","invalid"),undefined);
  assert.equal(ingestion("phc_test").url,"https://us.i.posthog.com/batch/");
  assert.equal(ingestion("phc_test","eu").url,"https://eu.i.posthog.com/batch/");
});

test("the capture payload contains ordered, anonymous funnel events only",()=>{
  const {events}=advanceFunnel(null,{name:"lab_opened",lab:"pastebin",source:"practice",text:"private"},100);
  const {api_key,batch}=captureBatch(events,"temporary","phc_test",100);
  assert.equal(api_key,"phc_test");
  assert.deepEqual(batch.map(e=>e.event),["session_started","first_lab_opened","lab_opened"]);
  assert.deepEqual(batch.map(e=>Date.parse(e.timestamp)),[100,101,102]);
  assert.ok(batch.every(e=>e.distinct_id==="temporary"));
  assert.deepEqual(batch[2].properties,{cohort:"first",lab:"pastebin",source:"practice",
    $process_person_profile:false,$geoip_disable:true});
});
