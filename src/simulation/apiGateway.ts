import type { Challenge } from "./types";

export const apiGateway: Challenge = {
  id: "api-gateway",
  name: "Design an API Gateway",
  description: "Route requests, authenticate clients, throttle noisy tenants, and isolate an unavailable backend.",
  difficulty: "intermediate",
  available: ["traffic","app","cache","database","queue","worker","limiter"],
  nodes: [
    { id:"users", type:"traffic", config:{capacity:300} },
    { id:"gateway", type:"app", config:{capacity:1500, queueLimit:3000} },
    { id:"auth", type:"database", config:{capacity:800, queueLimit:2000}, seed:{"token:alice":"ok","token:bob":"ok"} },
    { id:"limiter", type:"limiter", config:{capacity:100, windowMs:1000, queueLimit:500} },
    { id:"backend", type:"app", config:{capacity:500, queueLimit:1000} },
  ],
  edges: [
    ["users","gateway"],
    ["gateway","auth"],
    ["gateway","limiter"],
    ["gateway","backend"],
  ],
  requestTypes: ["read","write"],
  generate: (i:number) => {
    const r = i % 100;
    if (r < 60) return {type:"read", key:"r-"+i, value:"token:alice"};
    if (r < 85) return {type:"write", key:"w-"+i, value:"token:bob"};
    return {type:"read", key:"r-"+i, value:"token:bad"};
  },
  workloads: [
    { name:"Noisy tenant", description:"One client sends most of the traffic and trips the limiter.", generate: (i:number)=> ({type:"read", key:"r-"+i, value: i%3===0?"token:bob":"token:alice"}) },
    { name:"Backend outage", description:"Backend goes offline; gateway should isolate it.", generate: (i:number)=> ({type:"read", key:"r-"+i, value:"token:alice"}) },
  ],
  followups: () => [],
  *workflow(request) {
    const {type, key, value} = request;
    const token = value ?? "";
    const authRes = yield {target:"database", action:"get", key:token};
    if (!authRes) return {ok:false, reason:"unauthorized"};
    const decision = yield {target:"limiter", action:"check", key:token};
    if (!decision) return {ok:false, reason:"throttled"};
    const backendRes = yield {target:"app", action:"get", key, value:type};
    if (backendRes === undefined) return {ok:false, reason:"backend-unavailable"};
    return {ok:true, value:"ok"};
  },
  goals: {durationMs:12000, successFraction:0.99, p95Ms:300},
};
