import test from "node:test";
import assert from "node:assert/strict";
import {advance, recovered, startDemo} from "./homeDemo.ts";

for(const databaseFirst of [false,true]){
  test("homepage recovers "+(databaseFirst?"after trying the database":"with just the app upgrade"),()=>{
    const {run,demo}=startDemo();
    let state=demo;
    const play=move=>{
      state=advance(run,state,move);
      const frames=[state.frame];
      while(state.remaining){
        state=advance(run,state);
        frames.push(state.frame);
      }
      return frames;
    };
    assert.equal(demo.frame.replies,800);
    const spike=play("surge");
    assert.deepEqual(spike.map(f=>f.app.waiting),[200,400,600,800,1000]);
    assert.equal(state.frame.replies,1000);
    if(databaseFirst){
      play("db");
      assert.equal(state.frame.app.waiting,1600);
      assert.equal(state.frame.replies,1000);
      assert.equal(advance(run,state,"db"),state);
    }
    const peak=state.frame;
    const clearing=play("app");
    if(!databaseFirst)assert.ok(clearing.some(f=>f.db.waiting>0));
    assert.equal(state.before,peak);
    assert.ok(recovered(state.frame));
    assert.equal(state.frame.latency,100);
    assert.equal(advance(run,state),state);
    assert.deepEqual(startDemo().demo,demo);
  });
}
