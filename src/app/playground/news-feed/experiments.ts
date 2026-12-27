import type { Experiment } from "@/components/simulator/ExperimentNotes";

export const experiments: Experiment[]=[
  {
    id:"hybrid",title:"Hybrid baseline",
    predict:"How many fan-out jobs does a normal post create, and does the read path still assemble the timeline?",
    steps:["Load Starter. Run with the default Hybrid workload.","Post as Alice and inspect the fan-out queue and worker.","Read Bob's timeline and compare the cache hits with the background run."],
    watch:"Normal posts enqueue a small batch of fan-out jobs while Taylor's posts enqueue none. Reads assemble from the author feeds and cache them.",
    explanation:"The hybrid keeps writes cheap for normal authors and avoids fan-out entirely for the celebrity. The read path assembles from the source feeds, so results stay correct in both cases."},
  {
    id:"fanout-everything",title:"Fan-out everything",
    predict:"What happens to the fan-out queue when every celebrity post is also fanned out on write?",
    steps:["Switch the workload to Fan-out everything and Run.","Watch the fan-out queue depth and worker utilization climb.","Inspect the failure count and the oldest outstanding time."],
    watch:"One celebrity post creates many fan-out jobs. The queue fills and jobs are rejected while the worker saturates.",
    explanation:"Fan-out on write scales with followers. A celebrity with thousands of followers floods the queue and starves ordinary posts of worker capacity."},
  {
    id:"cache-sizing",title:"Cache sizing",
    predict:"How does a small feed cache change the read path?",
    steps:["Run with the Hybrid workload, then inspect the feeds cache hits and misses.","Lower the cache entry limit or TTL and run again.","Compare evictions and read latency."],
    watch:"A small cache evicts hot author feeds, so reads fall back to the database. A short TTL expires entries before they are reused.",
    explanation:"The feed cache absorbs reads of hot authors. Undersizing it moves that work back to the database and raises read latency."},
  {
    id:"worker-capacity",title:"Worker capacity",
    predict:"How much fan-out work can one worker absorb?",
    steps:["Keep the Fan-out everything workload and lower the fan-out worker capacity.","Run and watch the queue depth and oldest outstanding time.","Raise the worker capacity or add another worker connected to the same queue."],
    watch:"The queue grows when the worker cannot keep up. Extra workers share the queue and drain it faster.",
    explanation:"Consumers share the queue. Their combined processing rate sets the fan-out throughput, not the queue's own capacity."},
  {
    id:"fanout-offline",title:"Fan-out worker offline",
    predict:"Do reads still work when the fan-out worker is offline?",
    steps:["Run with the Hybrid workload, then take the fan-out worker offline.","Post as Alice and read Bob's timeline.","Bring the worker back online and watch the queued jobs drain."],
    watch:"Reads still assemble from the author feeds. The fan-out queue accumulates jobs while the worker is offline.",
    explanation:"The read path does not depend on the fan-out jobs, so it stays correct. The queue absorbs the write-side backlog until the worker recovers."},
];