import type { Challenge } from "./types";

const seed: Record<string,string> = {
  "meta:doc1": JSON.stringify({name:"doc1",chunks:3,version:1,author:"alice"}),
  "chunk:doc1:0": "AAA", "chunk:doc1:1": "BBB", "chunk:doc1:2": "CCC",
  "meta:doc2": JSON.stringify({name:"doc2",chunks:2,version:2,author:"bob"}),
  "chunk:doc2:0": "XX", "chunk:doc2:1": "YY",
};

export const fileStorage: Challenge = {
  id: "file-storage",
  name: "Design File Storage (Dropbox)",
  description: "Upload an object in chunks, resume interrupted uploads, synchronize metadata, and resolve concurrent updates.",
  difficulty: "intermediate",
  available: ["traffic","app","cache","database","queue","worker"],
  nodes: [
    { id:"users", type:"traffic", config:{capacity:200} },
    { id:"app", type:"app", config:{capacity:1000, queueLimit:2000} },
    { id:"database", type:"database", config:{capacity:800, queueLimit:5000}, seed },
    { id:"sync", type:"queue", config:{capacity:2000, delayMs:2, queueLimit:500, entries:2000, maxAttempts:3, retryMs:200} },
    { id:"worker", type:"worker", config:{capacity:400, delayMs:15} },
  ],
  edges: [
    ["users","app"],
    ["app","database"],
    ["app","sync"],
    ["sync","worker"],
  ],
  requestTypes: ["upload","download","sync"],
  generate: (i:number) => {
    const r = i % 100;
    if (r < 40) return {type:"download", key:"doc"+(i%2+1)};
    if (r < 70) return {type:"upload", key:"doc"+(i%3+1), value:JSON.stringify({author:"user"+(i%5), chunks:3})};
    return {type:"sync", key:"doc"+(i%2+1), value:JSON.stringify({version:i%5+1})};
  },
  workloads: [
    { name:"Upload-heavy", description:"Many concurrent uploads and chunk writes.", generate: (i:number)=> ({type:"upload", key:"doc"+(i%3+1), value:JSON.stringify({author:"user"+(i%5), chunks:3})}) },
    { name:"Sync-heavy", description:"Frequent metadata synchronization and conflict resolution.", generate: (i:number)=> ({type:"sync", key:"doc"+(i%2+1), value:JSON.stringify({version:i%5+1})}) },
  ],
  followups: () => [],
  *workflow(request) {
    const {type, key, value} = request;
    if (type === "upload") {
      let meta: any;
      try { meta = JSON.parse(value ?? "{}"); } catch { return {ok:false, reason:"bad-payload"}; }
      const chunks = meta.chunks ?? 3;
      const version = (meta.version ?? 1);
      for (let c = 0; c < chunks; c++) {
        yield {target:"database", action:"put", key:"chunk:"+key+":"+c, value:"data-"+key+"-"+c};
      }
      yield {target:"database", action:"put", key:"meta:"+key, value:JSON.stringify({name:key, chunks, version, author:meta.author})};
      yield {target:"queue", action:"enqueue", key:"sync:"+key, value:JSON.stringify({key, version})};
      return {ok:true, value:"uploaded"};
    }
    if (type === "download") {
      const metaRaw = yield {target:"database", action:"get", key:"meta:"+key};
      if (!metaRaw) return {ok:false, reason:"not-found"};
      let meta: any;
      try { meta = JSON.parse(metaRaw); } catch { return {ok:false, reason:"bad-meta"}; }
      for (let c = 0; c < (meta.chunks ?? 0); c++) {
        yield {target:"database", action:"get", key:"chunk:"+key+":"+c};
      }
      return {ok:true, value:"downloaded"};
    }
    if (type === "sync") {
      let v: any;
      try { v = JSON.parse(value ?? "{}"); } catch { return {ok:false, reason:"bad-payload"}; }
      const metaRaw = yield {target:"database", action:"get", key:"meta:"+key};
      if (!metaRaw) return {ok:false, reason:"not-found"};
      let meta: any;
      try { meta = JSON.parse(metaRaw); } catch { return {ok:false, reason:"bad-meta"}; }
      const newVersion = Math.max(meta.version ?? 0, v.version ?? 0);
      yield {target:"database", action:"put", key:"meta:"+key, value:JSON.stringify({...meta, version:newVersion})};
      return {ok:true, value:"synced"};
    }
    return {ok:false, reason:"unknown-request"};
  },
  goals: {durationMs:12000, successFraction:0.99, p95Ms:500},
};
