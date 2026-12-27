import type {Challenge,Request} from "./types";

const home="docs.test/", guide="docs.test/guide", faq="docs.test/faq";
const news="blog.test/", post="blog.test/post", tips="docs.test/tips";

export function site(stage:number):Record<string,string[]>{
  return {
    [home]:[guide,faq,news],
    [guide]:[tips],
    [faq]:stage>=3?[tips,home]:[],
    [news]:[post],
    [post]:stage>=3?[guide]:[],
    [tips]:[],
  };
}

export function crawler(stage:number):Challenge{
  const links=site(stage);
  function visit(key:string,depth:number):Request{
    return {type:"visit",key,depth,fault:stage===4 && key===guide?"temporary":undefined};
  }
  const c:Challenge={
    id:"crawler-"+stage,name:"Design a Web Crawler",difficulty:"Beginner",
    description:"Start at docs.test/. Workers discover links on a simulated site. Each client seeds once. The crawl stops expanding after four hops and the run ends at 6 seconds.",
    available:["traffic","app","queue","worker"],
    nodes:[
      {id:"seed",type:"traffic",config:{capacity:100}},
      {id:"frontier",type:"app"},
      {id:"jobs",type:"queue",config:{maxAttempts:stage===4?1:3,retryMs:400}},
      {id:"fetch",type:"worker",config:{capacity:10,delayMs:300}},
    ],
    edges:[["seed","frontier"],["frontier","jobs"],["jobs","fetch"]],
    schedule:{once:true,stopMs:6000,endMs:6000},
    requestTypes:["visit"],
    generate:()=>visit(home,0),
    followups:({key,depth=0})=>depth>=4?[]:(links[key]??[]).map(url=>({...visit(url,depth+1),parent:key})),
    *workflow({key},connected){
      if(!connected("queue")) return {ok:false,reason:"missing-queue"};
      if(connected("database")){
        const claimed=yield {target:"database",action:"claim",key,value:"Seen"};
        if(!claimed) return {ok:true,value:"skipped"};
      }
      if(connected("scheduler")) yield {target:"scheduler",action:"schedule",key:key.split("/")[0]};
      yield {target:"queue",action:"enqueue",key};
      return {ok:true,value:"queued"};
    },
    goals:{durationMs:6000,successFraction:1,p95Ms:200}
  };
  if(stage>=2){
    c.available.push("scheduler");
    c.nodes.push({id:"pace",type:"scheduler",config:{gapMs:stage===2?100:500}});
    c.edges.push(["frontier","pace"]);
  }
  if(stage>=3){
    c.available.push("database");
    c.nodes.push({id:"seen",type:"database"});
    if(stage===4) c.edges.push(["frontier","seen"]);
  }
  return c;
}

type Activity={ms:number;key:string;action:string;parent?:string;attempt?:number};
// A retry after a timeout is not a second completed download.
export function duplicateExample(events:Activity[]){
  const first=new Map<string,number>();
  for(const e of events){
    if(e.action!=="finished")continue;
    const previous=first.get(e.key);
    if(previous!==undefined)return {key:e.key,first:previous,again:e.ms};
    first.set(e.key,e.ms);
  }
  const skip=events.find(e=>e.action==="skipped");
  if(skip)return {key:skip.key,skipped:skip.ms,parent:skip.parent};
}

export function summarize(events:Activity[]){
  const starts=events.filter(e=>e.action==="started");
  const completed=events.filter(e=>e.action==="finished");
  const visited=new Set(completed.map(e=>e.key));
  const last=new Map<string,number>();
  let rushed=0;
  for(const e of starts){
    const host=e.key.split("/")[0];
    if(e.ms-(last.get(host)??-Infinity)<500) rushed++;
    last.set(host,e.ms);
  }
  const skipped=events.filter(e=>e.action==="skipped").length;
  const repeated=completed.length-visited.size;
  const recovered=completed.some(e=>(e.attempt??0)>1);
  return {rushed,visited,skipped,repeated,recovered,starts};
}

export function crawlPassed(stage:number,stats:ReturnType<ReturnType<typeof import("./engine").createSimulation>["snapshot"]>){
  const {visited,rushed,repeated,skipped,recovered}=summarize(stats.activity);
  const queues=Object.values(stats.metrics).flatMap(m=>m.broker?[m.broker]:[]);
  return stats.elapsedMs>=6000 && visited.size===Object.keys(site(stage)).length &&
    !stats.failures && !stats.pending && !stats.retired.some(q=>q.dead) &&
    queues.every(q=>!q.dead&&!q.queued&&!q.active&&!q.waiting) &&
    (stage<2||!rushed) && (stage<3||(!repeated && skipped>0)) && (stage<4||recovered);
}
