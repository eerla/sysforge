import test from "node:test";
import assert from "node:assert/strict";
import {createIndexLab,sizes,buildFrames,writeFrames,costs} from "./indexing.ts";

for(const size of sizes){
  test(size+" rows: lookup methods agree on first, last and absent links",()=>{
    const lab=createIndexLab(size);
    const scan=["bay","summer","missing"].map(key=>lab.find(key));
    assert.equal(scan[0].reads,1);
    assert.equal(scan[1].reads,size);
    assert.equal(scan[1].value,"https://example.com/beach");
    assert.equal(scan[2].comparisons,size);
    const {directory,rows}=lab.useIndex(true);
    assert.equal(directory.length,size);
    assert.ok(directory.every((e,i)=>rows[e.row].key===e.key&&(!i||directory[i-1].key<e.key)));
    for(const result of scan){
      const hit=lab.find(result.target);
      assert.equal(hit.row,result.row);
      assert.equal(hit.value,result.value);
      assert.equal(hit.reads,result.value?1:0);
      assert.ok(hit.comparisons<=Math.floor(Math.log2(size))+1);
      assert.equal(hit.comparisons,hit.steps.filter(s=>s.node==="index").length);
    }
  });
}
test("adding and removing the index preserves rows and maintains pointers on insert",()=>{
  const lab=createIndexLab(12);
  const first=lab.insert("spring");
  assert.equal(first.comparisons,0);
  assert.equal(first.position,undefined);
  const before=lab.useIndex(true);
  const write=lab.insert("april");
  assert.ok(write.comparisons>0);
  assert.equal(write.moved,13);
  assert.equal(lab.view().directory[write.position].row,13);
  assert.equal(before.directory.length,13);
  assert.equal(lab.find("spring").row,12);
  assert.equal(lab.find("april").row,13);
  assert.throws(()=>lab.insert("april"));
  assert.equal(lab.view().rows.length,14);
  lab.useIndex(false);
  assert.equal(lab.find("april").reads,14);
  assert.equal(createIndexLab(12).find("april").value,undefined);
});

for(const size of sizes)test(size+" links: replay keeps pointers and write counts consistent",()=>{
  const lab=createIndexLab(size);
  const rows=lab.view().rows;
  const before=lab.useIndex(true);
  const build=buildFrames(before);
  assert.ok(build.length<=14);
  assert.equal(build[0].entries.length,0);
  for(const frame of build){
    assert.equal(frame.entries.length,frame.reads);
    assert.ok(frame.entries.every((e,i)=>e.row<frame.reads&&rows[e.row].key===e.key&&(!i||frame.entries[i-1].key<e.key)));
  }
  const result=lab.insert("spring");
  const frames=writeFrames(before,result);
  assert.equal(frames[0].entries,before.directory);
  for(const frame of frames.filter(f=>f.shifted&&f.entries)){
    assert.equal(frame.entries.indexOf(null),size-frame.shifted);
    assert.deepEqual(frame.entries.filter(Boolean),before.directory);
  }
  const cost=costs(lab.view().rows,"spring");
  assert.equal(cost.moves,result.moved);
  assert.equal(cost.writeChecks,result.comparisons);
  assert.equal(cost.checks,lab.find("spring").comparisons);
  assert.equal(cost.scan,size+1);
  assert.equal(lab.view().rows.length,size+1);
});
