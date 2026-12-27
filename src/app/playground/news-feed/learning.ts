import {scenarios} from "../../../components/learning/scenarios.ts";
type Check=Parameters<typeof scenarios>[3];

const passed:Check=(i,{stats},_facts,event)=>{
  const feeds=stats.metrics.feeds;
  const fanout=stats.metrics.fanout?.broker;
  const worker=stats.metrics.fanoutWorker;
  if(i===0) return (feeds?.hits??0)>0 && (feeds?.misses??0)>0 && stats.successes>0;
  if(i===1) return (fanout?.delivered??0)>0 && (worker?.finished??0)>0 && stats.successes>0;
  if(i===2) return (feeds?.hits??0)>=2 && (feeds?.misses??0)>=1 && stats.successes>0;
  return !!event && event.request.type==="read" && !!event.trace.result?.ok && (event.trace.result.value??"").includes("Hybrid celebrity post");
};

export const learning=scenarios("news-feed","News Feed",[
  {
    id:"assemble",title:"Assemble on read",concept:"newsRead",
    goal:"Post as Alice, then read Bob's timeline cold and read it again. The first read should assemble from the database and populate the feed cache; the second should hit it.",
    hints:["Post as Alice, then read Bob's timeline.","The first read should miss the feed cache and fetch Alice's feed from the database.","Read Bob again; the second read should hit the cache."],
    lesson:"A read builds the timeline from the feeds of the authors followed, then caches those hot author feeds for later reads."},
  {
    id:"fanout",title:"Fan out on write",concept:"newsFanOut",
    goal:"Post as Alice (fan-out on write). Confirm the post succeeds and the fan-out queue and worker process its jobs. Inspect the queue depth and worker throughput.",
    hints:["Post as Alice; her followers receive fan-out jobs.","Watch the fan-out queue and worker in the metrics.","The post is acknowledged before the worker finishes; the queue drains in the background."],
    lesson:"Fan-out on write moves the work to the write side: the queue and worker handle the copies while the post is acknowledged immediately."},
  {
    id:"cache",title:"Cache hot feeds",concept:"newsCache",
    goal:"Read the same timeline more than once. Confirm the feed cache records hits and misses, then lower its entry limit or TTL in Sandbox and observe evictions and expiry.",
    hints:["Read Bob's timeline twice; the second read should hit the cache.","Inspect the feeds cache hits and misses.","Try a smaller cache entry limit or a shorter TTL to see evictions and expiry."],
    lesson:"Caching the author feed turns repeated reads into lookups. Invalidating it on a post keeps the data fresh."},
  {
    id:"celebrity",title:"Absorb a celebrity post",concept:"newsCelebrity",
    goal:"Post as Taylor with fan-out on write while the fan-out queue is busy, then post as Taylor with fan-out on read (or use the Hybrid workload) and read Dana's timeline. Confirm the post appears and the write path stays healthy.",
    hints:["Post as Taylor with fan-out on write; watch the fan-out queue grow.","Switch Taylor to fan-out on read, or choose the Hybrid workload.","Read Dana's timeline and confirm the Taylor post appears without a huge fan-out queue."],
    lesson:"Fan-out on write scales with followers, so a celebrity floods the system. Fan-out on read scales with readers, so the write stays fast and the hot feed cache absorbs the read load."},
],passed);