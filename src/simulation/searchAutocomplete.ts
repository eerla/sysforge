import type { Challenge } from "./types";

const seed: Record<string,string> = {
  "trie:a": JSON.stringify(["apple","app","ant"]),
  "trie:ap": JSON.stringify(["apple","app"]),
  "trie:app": JSON.stringify(["apple","app"]),
  "trie:an": JSON.stringify(["ant"]),
};

export const searchAutocomplete: Challenge = {
  id: "search-autocomplete",
  name: "Design Search Autocomplete",
  description: "Prefix lookup with a trie, cache popular prefixes, and refresh the index during traffic.",
  difficulty: "intermediate",
  available: ["traffic","app","cache","database"],
  nodes: [
    { id:"users", type:"traffic", config:{capacity:400} },
    { id:"app", type:"app", config:{capacity:2000, queueLimit:4000} },
    { id:"trie", type:"database", config:{capacity:1000, queueLimit:2000}, seed },
    { id:"cache", type:"cache", config:{capacity:5000, entries:200, ttlMs:5000, queueLimit:500} },
  ],
  edges: [
    ["users","app"],
    ["app","trie"],
    ["app","cache"],
  ],
  requestTypes: ["lookup","refresh"],
  generate: (i:number) => {
    const prefixes = ["a","ap","app","an","b","c"];
    const p = prefixes[i % prefixes.length];
    return {type:"lookup", key:p};
  },
  workloads: [
    { name:"Hot prefixes", description:"Repeated lookups of popular prefixes hit the cache.", generate: (i:number)=> ({type:"lookup", key: i%2===0?"app":"ap"}) },
    { name:"Index refresh", description:"Refresh the index during traffic and watch cache misses.", generate: (i:number)=> i%5===0?{type:"refresh", key:"a"}:{type:"lookup", key:"a"} },
  ],
  followups: () => [],
  *workflow(request) {
    const {type, key} = request;
    if (type === "lookup") {
      const hit = yield {target:"cache", action:"get", key:"prefix:"+key};
      if (hit !== undefined) return {ok:true, value:hit};
      const trie = yield {target:"database", action:"get", key:"trie:"+key};
      if (trie === undefined) return {ok:false, reason:"no-prefix"};
      yield {target:"cache", action:"put", key:"prefix:"+key, value:trie};
      return {ok:true, value:trie};
    }
    if (type === "refresh") {
      yield {target:"database", action:"put", key:"trie:"+key, value:JSON.stringify(["apple","app","ant","antenna"])};
      yield {target:"cache", action:"delete", key:"prefix:"+key};
      return {ok:true, value:"refreshed"};
    }
    return {ok:false, reason:"unknown-request"};
  },
  goals: {durationMs:12000, successFraction:0.99, p95Ms:100},
};
