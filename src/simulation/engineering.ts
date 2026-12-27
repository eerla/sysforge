import {createSimulation} from "./engine.ts";
import {components} from "./components.ts";
import {crawlPassed,summarize} from "./crawler.ts";
import {deliveryReport} from "./deliveryReport.ts";
import {budgetStatus,provisionedUnits} from "./costs.ts";
import {startViral,viralLimit} from "./viral.ts";
import type {Adapter} from "./workload";
import type {Challenge,Kind} from "./types";

export const briefs={
  "url-shortener":{title:"/summer goes viral",slug:"viral",stage:0,limit:viralLimit,seconds:30,
    story:"A concert announcement sends 80% of opens to /summer. Traffic jumps from 500 to 3,000 requests/s for 10 seconds, then returns to 500.",
    goal:"99.9% success · 95% of successful requests within 200 ms",
    rules:"40,000 requests, 95% opens and 5% creates. Databases start with 100 links. Pending requests count against success.",
    hint:"Every request needs an app. Repeated opens can reuse a cached destination, while creates still need the database."},
  "rate-limiter":{title:"Protect a busy API",slug:"protect",stage:3,limit:5,seconds:6.5,
    story:"Alice sends 60 requests in bursts across two servers. Keep her allowance consistent whichever server answers.",
    goal:"Allow 24 · Limit 36 · At most 8 approvals in any second across both servers",
    rules:"Six bursts of ten requests. Both servers must check one shared sliding window. An intentional HTTP 429 counts as a correct rejection.",
    hint:"Follow both apps’ outgoing wires. Independent counters each grant a full allowance. Check the client limit and window on the shared counter."},
  pastebin:{title:"A paste goes viral",slug:"popular",stage:2,limit:4,seconds:10,
    story:"A popular paste gets 100 opens/s, then 800/s for four seconds. Keep the text available without overspending.",
    goal:"99% success · 95% of successful requests within 150 ms",
    rules:"One sample paste starts in the index and object store. The test sends 3,700 opens over nine seconds and allows one second to drain.",
    hint:"Look at how often files is read. A connected cache can answer repeated reads without fetching the body again."},
  notifications:{title:"Flash sale delivery",slug:"sale",stage:2,limit:12,seconds:14,
    story:"Orders jump from 1,000 to 10,000/s for one second. A slow provider halves each worker’s processing rate.",
    goal:"Deliver all 21,000 messages by 14 s · No messages lost or left waiting",
    rules:"Traffic stops at 12 s. The last two seconds are for draining. Acceptance only means a message entered the queue.",
    hint:"If the queue fills, check buffer slots. If it still holds work at the end, increase worker capacity or connect another worker."},
  "web-crawler":{title:"Crawl without overwhelming hosts",slug:"crawl",stage:3,limit:6,seconds:6,
    story:"Start with one URL. Two sites link back to pages you have seen and the guide times out once.",
    goal:"Finish 6 pages once each · Space starts per host by ≥ 500 ms · Recover the timeout",
    rules:"The crawl has six seconds. Skip repeated discoveries and finish without failed or unfinished jobs. Retries must respect the same host gap.",
    hint:"Check the scheduler’s group gap, the queue’s maximum attempts and the database that remembers URLs."}
} as const;
export type Lab=keyof typeof briefs;
export function labFor(id?:string):Lab|undefined{
  return id&&Object.hasOwn(briefs,id)?id as Lab:undefined;
}

// Keep the existing scenario workflows, with separate starting conditions and drafts.
export function challengeLayout(lab:Lab,c:Challenge):Challenge{
  if(lab==="url-shortener")return c;
  return {...c,id:c.id+"-challenge",edges:lab==="pastebin"?c.edges.filter(([,to])=>to!=="hot"):c.edges,
    nodes:c.nodes.map(n=>lab==="web-crawler"&&n.type==="scheduler"?{...n,config:{...n.config,gapMs:100}}:n)};
}

type Stats=ReturnType<ReturnType<typeof createSimulation>["snapshot"]>;
function assess(lab:Lab,design:Challenge,m:Stats){
  const ofKind=(type:Kind)=>design.nodes.find(n=>n.type===type)?.id;
  const errors=m.failures-(m.reasons["rate-limited"]??0);
  if(lab==="rate-limiter"){
    const alice=m.checks?.clients.find(v=>v.key==="Alice");
    const routes=m.checks?.routes??[];
    const shared=routes.length===1&&routes[0].apps.length>=2;
    const allowed=alice?.allowed??0, limited=m.reasons["rate-limited"]??0,peak=alice?.peak??0;
    const pass=shared&&allowed===24&&limited===36&&peak<=8&&!errors&&!m.pending;
    return {pass,summary:`${allowed} allowed · ${limited} limited · peak ${peak}/s`,waiting:m.pending,
      node:shared?routes[0].node:ofKind("app"),tip:errors||m.pending?"Some requests never got a quota decision. Check the path to a counter.":!shared?"Both apps need to consult the same counter. Check their connections.":pass?"The shared allowance held across both apps.":"Check the allowance per client. Each rolling second should admit at most eight."};
  }
  if(lab==="notifications"){
    const r=deliveryReport(m,1);
    const pass=r.delivered===21000&&!r.issues.length;
    return {pass,summary:`${r.delivered} delivered · ${r.remaining} in progress · ${r.dead} dead letters`,waiting:r.remaining+m.pending,
      node:errors||!ofKind("worker")?ofKind("queue"):ofKind("worker"),
      tip:pass?"The workers drained the burst before the deadline.":r.issues[0]??"Check worker throughput and the queue."};
  }
  if(lab==="web-crawler"){
    const r=summarize(m.activity);
    const pass=crawlPassed(4,m);
    const waiting=Object.values(m.metrics).reduce((n,v)=>n+(v.broker?v.broker.queued+v.broker.active+v.broker.waiting:0),m.pending);
    return {pass,summary:`${r.visited.size}/6 pages · ${r.rushed} starts too close · ${r.repeated} repeats · ${r.recovered?"recovered":"no recovery"}`,waiting,
      node:ofKind(r.rushed?"scheduler":r.repeated?"database":"queue"),
      tip:pass?"The retry succeeded without rushing either host.":errors?"Check the route from the seed to the job queue.":r.rushed?"The same host received requests less than 500 ms apart. Check pacing.":r.repeated?"Pages were fetched repeatedly. Check URL tracking.":!r.recovered?"The guide timed out. Check whether the queue permits another attempt.":"Check for unfinished jobs or excessive delay."};
  }
  const fraction=m.successes/Math.max(1,m.arrivals);
  const pass=m.arrivals===3700&&fraction>=0.99&&m.p95Ms!==null&&m.p95Ms<=150;
  const node=design.nodes.filter(n=>n.type!=="traffic").sort((a,b)=>m.metrics[b.id].peakQueue-m.metrics[a.id].peakQueue)[0]?.id;
  return {pass,summary:`${(fraction*100).toFixed(2)}% successful · p95 ${m.p95Ms??"—"} ms`,waiting:m.pending,node,
    tip:pass?"The popular paste stayed fast through the spike.":node&&m.metrics[node].peakQueue>0?"Requests backed up at "+node+". Check how often it serves the same paste.":"Check that the app can read the index and the stored body."};
}

export function startTest(lab:Lab,design:Challenge,adapter?:Adapter){
  if(lab==="url-shortener"){
    if(!adapter)throw Error("URL request adapter required");
    return startViral(design,adapter);
  }
  if(design.nodes.filter(n=>n.type==="traffic").length!==1)throw Error("Use one traffic generator.");
  const brief=briefs[lab];
  const nodes=design.nodes.map(n=>({...n,userKeys:undefined,
    config:n.type==="traffic"?{...components.traffic.defaults,capacity:lab==="notifications"?1000:100}:n.config,
    seed:lab==="pastebin"&&n.type==="database"?{popular:JSON.stringify({object:"popular",bytes:100})}:
      lab==="pastebin"&&n.type==="object"?{popular:"Concert notes"}:undefined}));
  const fixed:Challenge={...design,nodes};
  if(lab==="pastebin"){
    fixed.generate=()=>({type:"open",key:"popular"});
    fixed.schedule={stopMs:9000,endMs:10000,rate:(kind,t)=>kind==="traffic"&&t>=2000&&t<6000?8:1};
  }
  if(lab==="notifications"){
    const spike=design.workloads![0].schedule!;
    fixed.schedule={...spike,rate:(kind,t)=>kind==="worker"?0.5:spike.rate!(kind,t)};
  }
  const sim=createSimulation(fixed,components);
  if(lab==="rate-limiter")sim.setWorkload(3);
  const cost=provisionedUnits(nodes,components),budget=budgetStatus(cost,brief.limit)!;
  const peakIn:Record<string,number>={},peakBacklog:Record<string,number>={};
  let last=sim.snapshot();
  const tick=lab==="rate-limiter"||lab==="web-crawler"?250:500;
  return ()=>{
    if(last.elapsedMs>=brief.seconds*1000)throw Error("Test finished");
    const stats=sim.advance(tick);
    const moving=Object.keys(stats.paths).filter(k=>stats.paths[k]>(last.paths[k]??0));
    for(const {id} of nodes){
      const v=stats.metrics[id];
      peakIn[id]=Math.max(peakIn[id]??0,(v.received-last.metrics[id].received)*1000/tick);
      peakBacklog[id]=Math.max(peakBacklog[id]??0,v.backlog,v.peakQueue);
    }
    const rate=(stats.arrivals-last.arrivals)*1000/tick;
    last=stats;
    const done=stats.elapsedMs===brief.seconds*1000;
    const report=assess(lab,design,stats);
    return {stats,moving,peakIn:{...peakIn},peakBacklog:{...peakBacklog},cost,budget,done,rate,...report,
      failed:stats.failures-(stats.reasons["rate-limited"]??0),met:done&&report.pass&&budget.within};
  };
}
export type TestResult=ReturnType<ReturnType<typeof startTest>>;
