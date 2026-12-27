import type { Challenge } from "./types";

const fans = Array.from({length:100},(_,i)=>"fan-"+String(i).padStart(3,"0"));
const readers = ["bob","carol","dave","erin","frank", ...fans];
const writers = ["alice","carol","dave","erin","frank"];

function buildSeed() {
  const seed: Record<string,string> = {
    "follows:bob": "alice,celebrity",
    "follows:carol": "alice",
    "follows:dave": "alice,celebrity,carol",
    "follows:erin": "celebrity",
    "follows:frank": "alice,celebrity",
    "follows:alice": "carol",
    "follows:taylor": "alice",
    "followers:alice": "bob,carol,dave,frank",
    "followers:carol": "bob,dave",
    "followers:dave": "erin",
    "followers:erin": "frank,bob",
    "followers:frank": "carol,dave",
    "feed:alice": JSON.stringify(["a1:Hello from Alice","a2:Systems are hard"]),
    "feed:celebrity": JSON.stringify(["t1:Celebrity post one","t2:Building systems"]),
    "feed:carol": JSON.stringify(["c1:Hello from Carol"]),
    "post:a1": "alice|Hello from Alice",
    "post:a2": "alice|Systems are hard",
    "post:t1": "celebrity|Celebrity post one",
    "post:t2": "celebrity|Building systems",
    "post:c1": "carol|Hello from Carol",
  };
  const followers = ["bob","carol","dave","erin","frank", ...fans];
  for (let i=100;i<5000;i++) followers.push("fan-"+String(i).padStart(4,"0"));
  seed["followers:celebrity"] = followers.join(",");
  for (const fan of fans) seed["follows:"+fan] = "celebrity";
  return seed;
}

function makeGenerate(celebrityMode: "read"|"write", readRatio: number, writeShare: number = 40) {
  return (i:number, source:string) => {
    if (i % 100 < readRatio) return {type:"read", key:readers[i % readers.length]};
    if (i % 100 < readRatio + writeShare) {
      const author = writers[Math.floor(i/7) % writers.length];
      return {type:"post", key:"p-"+source+"-"+i, value:JSON.stringify({author, content:"Background post "+i, mode:"write"})};
    }
    return {type:"post", key:"p-"+source+"-"+i, value:JSON.stringify({author:"celebrity", content:"Celebrity post "+i, mode:celebrityMode})};
  };
}

export const newsFeed: Challenge = {
  id: "news-feed",
  name: "Design a News Feed",
  description: "Assemble a timeline from the feeds of the people you follow. Fan out ordinary posts, but route celebrity posts through read-time assembly so one author cannot flood every follower.",
  difficulty: "intermediate",
  available: ["traffic","app","cache","database","queue","worker"],
  nodes: [
    { id:"users", type:"traffic", config:{capacity:300} },
    { id:"feed", type:"app", config:{capacity:1500, queueLimit:3000} },
    { id:"feeds", type:"cache", config:{capacity:10000, entries:500, ttlMs:30000, queueLimit:500} },
    { id:"database", type:"database", config:{capacity:1500, queueLimit:5000}, seed:buildSeed() },
    { id:"fanout", type:"queue", config:{capacity:60000, delayMs:2, queueLimit:4000, entries:60000, maxAttempts:3, retryMs:250} },
    { id:"fanoutWorker", type:"worker", config:{capacity:3000, delayMs:20} },
  ],
  edges: [
    ["users","feed"],
    ["feed","feeds"],
    ["feed","database"],
    ["feed","fanout"],
    ["fanout","fanoutWorker"],
  ],
  requestTypes: ["read","post"],
  generate: makeGenerate("read", 40),
  workloads: [
    {
      name:"Fan-out everything",
      description:"Celebrities also fan out on write. One post creates many queue jobs, so the fan-out queue and worker become the bottleneck.",
      generate: makeGenerate("write", 40),
    },
    {
      name:"Read-heavy",
      description:"Mostly reads with fewer writes. Cache hits should dominate and fan-out work should drop.",
      generate: makeGenerate("read", 80, 10),
    },
  ],
  followups: () => [],
  *workflow(request) {
    const {type, key, value} = request;
    if (type === "read") {
      const follows = yield {target:"database", action:"get", key:"follows:"+key};
      const authors = follows ? follows.split(",") : [];
      const entries: string[] = [];
      for (const author of authors) {
        let feed = yield {target:"cache", action:"get", key:"feed:"+author};
        if (feed === undefined) {
          feed = yield {target:"database", action:"get", key:"feed:"+author};
          if (feed !== undefined) yield {target:"cache", action:"put", key:"feed:"+author, value:feed};
        }
        if (feed) {
          try { entries.push(...JSON.parse(feed) as string[]); } catch { entries.push(feed); }
        }
      }
      const seen = new Set<string>();
      const merged: string[] = [];
      for (const entry of entries) {
        const id = entry.slice(0, entry.indexOf(":"));
        if (id && !seen.has(id)) { seen.add(id); merged.push(entry); }
      }
      return {ok:true, value: merged.slice(0,20).join("|")};
    }
    if (type === "post") {
      let post: {author:string; content:string; mode?: "write"|"read"};
      try { post = JSON.parse(value ?? ""); } catch { return {ok:false, reason:"bad-payload"}; }
      if (!post.author || post.content === undefined) return {ok:false, reason:"bad-payload"};
      const postId = key;
      yield {target:"database", action:"put", key:"post:"+postId, value:JSON.stringify(post)};
      const existing = yield {target:"database", action:"get", key:"feed:"+post.author};
      let entries: string[] = [];
      if (existing) { try { entries = JSON.parse(existing); } catch { entries = []; } }
      entries.unshift(postId+":"+post.content);
      yield {target:"database", action:"put", key:"feed:"+post.author, value:JSON.stringify(entries.slice(0,50))};
      yield {target:"cache", action:"delete", key:"feed:"+post.author};
      if (post.mode !== "read") {
        const followers = yield {target:"database", action:"get", key:"followers:"+post.author};
        const list = followers ? followers.split(",") : [];
        const batch = 50;
        for (let i=0; i<list.length; i+=batch) {
          yield {target:"queue", action:"enqueue", key:"fanout:"+postId+":"+i, value:JSON.stringify({postId, author:post.author, from:i, to:Math.min(i+batch, list.length)})};
        }
      }
      return {ok:true, value:"posted"};
    }
    return {ok:false, reason:"unknown-request"};
  },
  goals: {durationMs:12000, successFraction:0.99, p95Ms:400},
};
