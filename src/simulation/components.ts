import type { Context, Decision, Registry } from "./types";
import { guides } from "./guides.ts";

function dispatch(c: Context): Decision {
  const ready = c.targets.filter(c.healthy);
  if (!ready.length) return { error: "no-healthy-target" };
  return { route: ready[c.cursor++ % ready.length] };
}

export function usedBytes(c:Context){
  let bytes=0;
  for(const item of c.store.values()) if(item.expires>c.now) bytes+=item.bytes??0;
  return bytes;
}

function storage(c: Context): Decision {
  const { call, config, store, metrics, now } = c;
  if (!call) return { error: "missing-operation" };
  const cached = config.entries !== undefined;
  const key = call.key;
  const item = store.get(key);
  if (item && item.expires <= now) store.delete(key);
  if (call.action === "get") {
    const current = store.get(key);
    if (cached) {
      if (current) {
        metrics.hits++;
        store.delete(key);
        store.set(key, current);
      } else metrics.misses++;
    }
    return { reply: current?.value };
  }
  if (call.action === "delete") {
    const item = store.get(key);
    store.delete(key);
    return { reply: item && item.expires > now ? item.value : undefined };
  }
  if (call.action==="claim" && store.has(key)) return {reply:undefined};
  if (call.action === "update" && !store.has(key)) return { error: "missing-key" };
  if (call.action === "insert" && store.has(key)) return { error: "duplicate-key" };
  if (call.value === undefined) return { error: "missing-value" };
  const bytes=call.bytes;
  if(c.storage && bytes!==undefined){
    const max=c.storage.capacityMiB*1048576;
    let required=usedBytes(c)-(store.get(key)?.bytes??0)+bytes;
    if(bytes>max || (!cached && required>max)) return {error:"storage-full"};
    if(cached && required>max) for(const [id,record] of store){
      if(id===key) continue;
      store.delete(id);
      if(record.expires>now){
        required-=record.bytes??0;
        metrics.evictions++;
      }
      if(required<=max) break;
    }
  }
  store.delete(key);
  if (config.entries && store.size >= config.entries) {
    for (const [id,item] of store) if (item.expires <= now) store.delete(id);
    if (store.size >= config.entries) {
      store.delete(store.keys().next().value!);
      metrics.evictions++;
    }
  }
  store.set(key, { bytes,value: call.value, origin:call.origin ?? "Traffic", expires: Math.min(call.expires ?? Infinity, now + (config.ttlMs ?? Infinity)) });
  return { reply: call.value };
}

// Output capabilities also determine which types accept incoming connections.
// Defaults double as the numeric configuration fields exposed to the inspector.
export const components: Registry = {
  traffic: {
    guide:guides.traffic,
    label: "Traffic generator", category: "Workload", outputs: ["balancer","app"],
    defaults: { capacity: 500, delayMs: 1, queueLimit: 0 },
    process: c => c.targets.length === 1 ? { route: c.targets[0] } : { error: "missing-entry" },
  },
  balancer: {
    guide:guides.balancer,
    label: "Load balancer", category: "Routing", outputs: ["app"],
    defaults: { capacity: 10000, delayMs: 1, queueLimit: 500 },
    process: dispatch,
  },
  app: {
    guide:guides.app,
    label: "Application server", category: "Compute", outputs: ["cache","database","queue","limiter","object","scheduler"],
    defaults: { capacity: 1500, delayMs: 3, queueLimit: 3000 },
    process: () => ({ startWorkflow: true }),
  },
  cache: {
    guide:guides.cache,
    label: "Cache", category: "Storage", outputs: [],
    defaults: { capacity: 10000, delayMs: 1, queueLimit: 500, entries: 1000, ttlMs: 60000 },
    process: storage,
  },
  scheduler:{
    label:"Scheduler",category:"Policy",outputs:[],guide:guides.scheduler,
    defaults:{capacity:1000,delayMs:1,queueLimit:100,gapMs:500},
    process:c=>c.call?.action==="schedule"?{reply:c.call.key}:{error:"missing-group"},
  },
  object: {
    guide:guides.object, label:"Object storage", category:"Storage", outputs:[],
    defaults:{capacity:250, delayMs:35, queueLimit:500}, process:storage,
  },
  database: {
    guide:guides.database,
    label: "Database", category: "Storage", outputs: [],
    defaults: { capacity: 1000, delayMs: 12, queueLimit: 5000 },
    process: storage,
  },
  queue: {
    guide:guides.queue,
    label:"Message queue",category:"Messaging",outputs:["worker"],
    defaults:{capacity:12000,delayMs:2,queueLimit:500,entries:10000,maxAttempts:3,retryMs:250},
    process:c=>c.call?.action==="enqueue"?{enqueue:true}:{error:"missing-operation"},
  },
  worker: {
    guide:guides.worker,
    label:"Worker",category:"Compute",outputs:[],
    defaults:{capacity:2000,delayMs:20,queueLimit:0},
    process:c=>c.call?.action==="consume"?{consume:true}:{error:"missing-operation"},
  },
  limiter:{
    label:"Rate limiter",category:"Policy",outputs:[],guide:guides.limiter,
    defaults:{capacity:5000,delayMs:1,queueLimit:100,limit:10,windowMs:1000,burst:5},
    process(c){
      const policy=c.call?.value;
      if(c.call?.action!=="check" || !c.quota || (policy!=="fixed" && policy!=="token" && policy!=="sliding"))
        return {error:"invalid-policy"};
      const check=c.quota.check(c.call.key,c.now,policy,c.config);
      return {reply:check.allowed?"allow":"deny",check};
    },
  },
};


