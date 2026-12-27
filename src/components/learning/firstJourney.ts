export const levels=[
  {title:"How systems work",concept:"Requests, state and traffic",question:"What happens when you open a link?",topics:["Trace a request","Wire a service","Read the gauges"]},
  {title:"Build a backend",concept:"Storage and access",question:"How does a second request find the right data?",topics:["Create and open a short link","Separate metadata and bytes","Protect a write","Control access"]},
  {title:"Handle growth",concept:"Capacity, caching and limits",question:"Which component runs out of capacity first?",topics:["Find the limit","Read through a cache","Scale the serving tier","Share a request budget"]},
  {title:"Work asynchronously",concept:"Queues, retries and workers",question:"If a request succeeded, did the work finish?",topics:["Separate acceptance from delivery","Retry safely","Schedule work once"]},
  {title:"Distribute state",concept:"Replication and sharding",question:"What happens when two machines disagree?",topics:["Read from replicas","Divide the data","Deliver a conversation","Build a feed"]},
  {title:"Run in production",concept:"Reliability and recovery",question:"How would you keep a service useful during an outage?",topics:["Measure user impact","Keep a service usable","Recover and operate","Defend a design"]}
];
export const steps=["0A","0B","0C","1A"] as const;
export const firstUrl="/playground/url-shortener?journey=first&mission=";
export function journeyProgress(records:Record<string,string[]>){
  const topics=roadmapStatus(records).flat();
  const completed=steps.filter(id=>topics.some(t=>t.id===id && t.done));
  return {completed,next:steps.find(id=>!completed.includes(id))};
}
export function traffic(rate:number){
  const completed=Math.min(rate,1000);
  return {completed,waiting:rate-completed};
}

// Each mission is owned by one roadmap topic. Unmapped topics are previews.
export const practiceByTopic:Record<string,[string,string[]][]>={
  "0B":[["url-shortener",["wire"]]],
  "1A":[["url-shortener",["link"]]],
  "1B":[["pastebin",["Save","Split"]]],
  "2A":[["url-shortener",["load"]]],
  "2B":[["url-shortener",["hit","fresh"]],["pastebin",["Expire"]]],
  "2C":[["url-shortener",["share","survive"]]],
  "2D":[["rate-limiter",["Fixed","Bucket","Rolling","Counter"]]],
  "3A":[["notifications",["Intake","Delivery","Burst","Consumers"]]],
  "3B":[["notifications",["Recovery"]]],
  "3C":[["web-crawler",["Discover","Pace","Cycle","Retry"]]],
  "4A":[["url-shortener",["replica"]]],
  "4B":[["url-shortener",["shard"]]],
  "4C":[["chat-application",["simple","offline","outage","idempotent"]]],
  "4D":[["news-feed",["assemble","fanout","cache","celebrity"]]]
};

export function topicForMission(course:string,mission:string){
  return Object.keys(practiceByTopic).find(id=>
    practiceByTopic[id].some(([lab,missions])=>lab===course && missions.includes(mission)));
}

export function roadmapStatus(records:Record<string,string[]>){
  return levels.map((level,index)=>level.topics.map((title,i)=>{
    const id=index+String.fromCharCode(65+i);
    const tasks=(practiceByTopic[id]??[]).flatMap(([lab,missions])=>
      missions.map(mission=>({lab,mission,done:records[lab]?.includes(mission)??false})));
    const primer=id==="0A" || id==="0C";
    const available=primer || tasks.length>0;
    const done=primer?!!records.foundations?.includes(id):available && tasks.every(t=>t.done);
    const target=tasks.find(t=>!t.done)??tasks[0];
    const href=target && ((id==="0B" || id==="1A" ? firstUrl : "/playground/"+target.lab+"?mission=")+encodeURIComponent(target.mission));
    return {title,id,available,done,target,href};
  }));
}
