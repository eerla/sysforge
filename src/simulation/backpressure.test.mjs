import {test} from "node:test";
import assert from "node:assert/strict";
import {createBurst,example} from "./backpressure.ts";

for(const [preset,total,excess] of [["viral",20000,12000],["small",6000,2000]]){
  for(const mode of ["all","buffer","reject","slow"]){
    test(preset+" / "+mode+" accounts for every click during spike and recovery",()=>{
      const run=createBurst(mode,preset);
      const baseline=run.view();
      assert.equal(baseline.offered,0);
      assert.deepEqual(run.view(),baseline);
      const lost=mode==="reject"?excess:mode==="buffer"?Math.max(0,excess-2000):0;
      let f=baseline;
      for(let i=1;i<=12&&!f.done;i++){
        f=run.tick();
        assert.equal(f.offered,Math.min(i,4)*total/4);
        assert.equal(f.offered,f.held+f.submitted);
        assert.equal(f.submitted,f.queue+f.active+f.rejected+f.finished);
        assert.equal(f.rejected,f.denied+f.overflow);
        assert.deepEqual(run.view(),f);
        if(i===4){
          assert.equal(f.queue,mode==="all"?excess:mode==="buffer"?2000:0);
          assert.equal(f.held,mode==="slow"?excess:0);
          assert.equal(f.rejected,lost);
          const path=example(f);
          assert.equal(path.at(-1).node,"sender");
          assert.equal(!!path.at(-1).error,lost>0);
          if(lost)assert.match(path[1].label,mode==="reject"?/429/:/503/);
          if(mode==="slow")assert.equal(path[1].node,"sender");
        }
      }
      assert.ok(f.done);
      assert.equal(f.queue+f.held+f.active,0);
      assert.equal(f.finished,total-lost);
      assert.equal(f.rejected,lost);
      assert.deepEqual(run.tick(),f);
    });
  }
}

function drain(mode,settings={}){
  const r=createBurst(mode,"viral",settings);
  let f=r.view();
  for(let i=0;!f.done&&i<30;i++){
    f=r.tick();
    assert.equal(f.offered,f.held+f.submitted+f.dropped);
    assert.equal(f.submitted,f.finished+f.queue+f.active+f.rejected);
  }
  assert.ok(f.done);
  return f;
}

test("the same total wait moves upstream and replay uses a completed click",()=>{
  const all=drain("all"), slow=drain("slow"), limited=drain("reject");
  assert.equal(all.mean,3005);
  assert.equal(slow.mean,all.mean);
  assert.equal(slow.senderMean,3000);
  assert.equal(all.senderMean,0);
  assert.equal(all.completionMs,10004);
  assert.equal(slow.completionMs,all.completionMs);
  assert.equal(limited.mean,5);
  assert.equal(limited.completionMs,4004);
  assert.equal(slow.success.sent-slow.success.click,6000);
  assert.match(example(slow).at(-1).label,/6005 ms/);
  assert.match(example(limited,limited.success).at(-1).label,/302/);
});

test("full sender drops locally, ignoring credits overflows the service",()=>{
  const finite=drain("slow",{sender:"finite"});
  const ignore=drain("slow",{sender:"ignore"});
  assert.equal(finite.dropped,10000);
  assert.equal(finite.rejected,0);
  assert.equal(finite.submitted,10000);
  assert.equal(finite.refusal.sent,null);
  assert.ok(example(finite).every(h=>h.node==="sender"));
  assert.equal(ignore.dropped,0);
  assert.equal(ignore.overflow,12000);
  assert.equal(ignore.denied,0);
  assert.equal(ignore.senderMean,0);
  assert.match(example(ignore)[1].label,/503/);
});

test("demand, app capacity and queue size can each be varied independently",()=>{
  assert.equal(drain("buffer",{rate:2500}).rejected,0);
  assert.equal(drain("buffer",{rate:2500,buffer:1000}).rejected,1000);
  assert.equal(drain("buffer",{rate:2500,buffer:1000,capacity:3000}).rejected,0);
  for(const mode of ["all","slow","reject","buffer"]){
    const f=drain(mode,{rate:1500});
    assert.equal(f.finished,6000);
    assert.equal(f.mean,5);
    assert.equal(f.completionMs,4004);
    assert.equal(f.refusal,undefined);
  }
});
