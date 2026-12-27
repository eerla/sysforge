import {concepts} from "./layerA.ts";

export const experiments=concepts.flatMap(level=>level.topics).filter(t=>t.action);
export const labNames:Record<string,string>={
  "url-shortener":"URL Shortener",pastebin:"Pastebin","rate-limiter":"Rate Limiter",
  notifications:"Notification System","web-crawler":"Web Crawler"
};

type Connection={topic:number;lab:string;mission:string;task:string;related?:boolean};
const url="url-shortener";
export const connections:Connection[]=[
  {topic:1,lab:url,mission:"wire",task:"Connect a visitor, an app and a database."},
  {topic:1,lab:url,mission:"link",task:"Create a link and follow its redirect."},
  {topic:2,lab:url,mission:"load",task:"Watch response time as traffic grows."},
  {topic:3,lab:url,mission:"load",task:"Find the growing queue and clear it."},
  {topic:4,lab:url,mission:"share",task:"Add a second app server and share the work."},
  {topic:5,lab:url,mission:"share",task:"Route two opens through different servers."},
  {topic:5,lab:url,mission:"survive",task:"Take a server offline and open the link again."},
  {topic:6,lab:url,mission:"hit",task:"Open the same link twice. Which read skips the database?"},
  {topic:6,lab:url,mission:"fresh",task:"Change a cached destination and verify the new redirect."},
  {topic:6,lab:"pastebin",mission:"Expire",task:"Check what happens to a cached paste when it expires."},
  {topic:7,lab:"rate-limiter",mission:"Fixed",task:"Send requests across a window boundary."},
  {topic:7,lab:"rate-limiter",mission:"Bucket",task:"Tune a token bucket to absorb a burst."},
  {topic:7,lab:"rate-limiter",mission:"Rolling",task:"Enforce a rolling limit."},
  {topic:7,lab:"rate-limiter",mission:"Counter",task:"Share one allowance across two servers."},
  {topic:7,lab:"web-crawler",mission:"Pace",task:"Space out requests to the same host."},
  {topic:3,lab:"notifications",mission:"Consumers",task:"Find the slow workers and drain the queue."},
  {topic:7,lab:"notifications",mission:"Burst",task:"Buffer a burst and deliver the backlog."},
  {topic:8,lab:url,mission:"link",related:true,task:"Inspect the stored short code. Index lookup is simulated only in the experiment."},
  {topic:9,lab:url,mission:"replica",task:"Open one link from both the primary and its copy."},
  {topic:10,lab:url,mission:"shard",task:"Route two short codes to different writable databases."}
];

export function forLab(id:string,mission?:string){
  return connections.filter(c=>c.lab===id&&(!mission||mission===c.mission));
}
export function forTopic(id:number){
  const matches=connections.filter(c=>c.topic===id);
  return matches.filter((c,i)=>matches.findIndex(other=>other.lab===c.lab)===i);
}
export function missionUrl(c:Connection){
  return "/playground/"+c.lab+"?mission="+encodeURIComponent(c.mission);
}
