import test from "node:test";
import assert from "node:assert/strict";
import {links,route,requests,sample,trace} from "./sharding.ts";

for(const work of ["reads","hot","writes"]){
  test(work+" preserves records and requests under all three layouts",()=>{
    const [single,owner,code]=["single","owner","code"].map(layout=>sample(layout,work));
    for(const run of [single,owner,code]){
      assert.equal(new Set(run.shards.flatMap(s=>s.records.map(r=>r.key))).size,100);
      assert.equal(run.shards.reduce((n,s)=>n+s.arrivals,0),1600);
      for(const s of run.shards){
        assert.equal(s.successes+s.pending+s.failures,s.arrivals);
        assert.equal(s.failures,0);
        assert.ok(s.backlog<=s.pending);
      }
    }
    assert.deepEqual(owner.shards.map(s=>s.records.length),[80,20]);
    assert.deepEqual(code.shards.map(s=>s.records.length),[50,50]);
    if(work==="hot"){
      assert.equal(requests(work).filter(r=>r.key==="summer").length,1280);
      assert.ok(code.shards.find(s=>s.id===route(links[0],"code")).backlog>0);
    }else{
      assert.ok(single.backlog>owner.backlog&&owner.backlog>0);
      assert.equal(code.backlog,0);
      assert.ok(code.replies>owner.replies);
    }
  });
}
test("a single writable copy follows its key and replay preserves the old value",()=>{
  const write=trace(links,"owner",links[0],true);
  assert.equal(write[2].node,"A");
  assert.equal(write[0].rows[0].value,"/beach");
  const saved=write.at(-1).rows;
  const read=trace(saved,"code",saved[0],false);
  assert.equal(read[2].node,"B");
  assert.match(read.at(-1).label,/mountains/);
  assert.equal(saved[1],links[1]);
});
