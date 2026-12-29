"use client";
import {learning} from "./learning";

import {useState} from "react";
import {Playground,type RequestPanelProps} from "@/components/simulator/Playground";
import {crawlPassed,crawler,duplicateExample,site,summarize} from "@/simulation/crawler";
import s from "./crawler.module.css";

const lessons=[
  {
    id:"discover",title:"Discover links",detail:"Queue and workers",
    predict:"How many pages can a single starting URL reveal?",
    steps:["Choose Starter and take fetch offline. Run once and inspect jobs.","Bring fetch online and run again. Watch which pages appear after the first fetch.","Select a page to compare its outgoing links with the event log."],
    watch:"A queued URL has been accepted. Only a finished fetch can reveal more links.",
    explanation:"The frontier is the list of URLs waiting for a visit. Workers feed discovered links back through the client input. If no worker runs, discovery stops even when the queue is healthy.",
    goal:"Finish all six pages from one seed."
  },
  {
    id:"pace",title:"Pace requests",detail:"Per-host scheduling",
    predict:"Should a request to blog.test wait just because docs.test is busy?",
    steps:["Run once. Compare start times for the same website in the log.","Select pace and set Group gap to 500 ms. Apply and run again.","Connect a second worker to jobs and compare same-host starts."],
    watch:"A fast worker may start several requests before earlier ones finish. Count starts less than 500 ms apart on the same host.",
    explanation:"The scheduler tracks the last start per host. A worker can skip a waiting URL to start an eligible one for a different site. Too large a gap can leave pages unfinished.",
    goal:"Finish all six pages with at least 500 ms between starts on each host."
  },
  {
    id:"seen",title:"Break the loop",detail:"Deduplication",
    predict:"What happens when the FAQ links to the home page and two pages link to tips?",
    steps:["Run with seen disconnected. Select docs.test/ to see repeated visits.","Select frontier and use Connect to to add seen. Run again.","Inspect seen. Compare its six records with the number of skipped discoveries."],
    watch:"Repeated discoveries are normal. Repeated successful downloads waste work.",
    explanation:"The database claims each URL in a single operation before queueing. Later discoveries skip it. Seen means claimed, so a publish failure can still leave an unfetched URL. Reset the run after repairing a broken connection.",
    goal:"Keep the host gap, finish all six once and skip repeated links."
  },
  {
    id:"retry",title:"Recover a fetch",detail:"Retries and dead letters",
    predict:"If a URL is marked seen and its first fetch fails, will another link rescue it?",
    steps:["Run once. The guide times out on its first attempt. Inspect the jobs queue.","Change Max attempts on jobs from 1 to 2. Apply and run again.","Select docs.test/guide to find the second attempt and compare start times."],
    watch:"Retries stay on the original job. A second discovery of the guide is still skipped.",
    explanation:"A dead letter is a job with no tries left. Changing the retry limit affects future attempts. Run again starts a fresh crawl so the same timeout can be tested under the new policy.",
    goal:"Recover the timeout, keep the gap and finish all six once without dead letters."
  }
];

function Monitor({guided,stats,running,stage}:RequestPanelProps & {stage:number}){
  const [filter,select]=useState("");
  const pages=site(stage);
  const lesson=lessons[stage-1];
  const {visited,rushed,repeated,skipped,starts}=summarize(stats.activity);
  const queues=Object.values(stats.metrics).flatMap(m=>m.broker?[m.broker]:[]);
  const dead=queues.reduce((n,q)=>n+q.dead,0)+stats.retired.reduce((n,q)=>n+q.dead,0);
  const outstanding=queues.reduce((n,q)=>n+q.queued+q.active+q.waiting,0);
  const done=stats.elapsedMs>=6000;
  const passed=crawlPassed(stage,stats);
  const example=stage>=3?duplicateExample(stats.activity):undefined;
  const events=stats.activity.filter(e=>!filter||filter===e.key).reverse();
  const hint=stats.failures?"Check rejected requests and connections.":dead?"Inspect jobs and its attempt limit.":
    stage>=2&&rushed?"Check the scheduler connection and group gap.":stage>=3&&repeated?"Connect frontier to a shared database.":
    "Check the queue, worker connections and time remaining.";
  return <section className={s.monitor} aria-label="Crawl monitor">
    <strong role="status" data-warn={done&&!passed}>{done?passed?guided?"Run complete · ":"Goal met · ":"Review run · ":"Goal · "}{lesson.goal} {done&&!passed&&!guided&&hint}</strong>
    {!guided && <p>{lesson.steps[0]} {lesson.steps[1]}</p>}
    <div className={s.numbers}>
      <b>{visited.size} / 6 pages</b><span>{outstanding} outstanding</span><span>{starts.length} starts</span>
      {stage>=2&&<span>{rushed} too close</span>}
      {stage>=3&&<><span>{repeated} repeats</span><span>{skipped} skipped</span></>}
      <span>{dead} dead letters</span>
    </div>
    {example&&<div className={s.example}>
      <span><b>{example.key}</b> {example.again!==undefined
        ? "finished twice, at "+example.first+" ms and "+example.again+" ms. The second download was extra work."
        : (example.parent?"was found again from "+example.parent:"was found again")+" at "+example.skipped+" ms. The crawler skipped that discovery before queueing it."}</span>
      <button aria-pressed={filter===example.key} onClick={()=>select(filter===example.key?"":example.key)}>
        {filter===example.key?"Show all events":"Trace this page"}
      </button>
    </div>}
    <div className={s.grid}>
      <div>
        <small>Simulated site · Select a page to filter events. The arrow ← in the log points to the page that discovered it.</small>
        <div className={s.graph}>
          <svg viewBox="0 0 440 222" preserveAspectRatio="none" aria-hidden="true">
            <defs><marker id="tip" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#96aec9"/></marker></defs>
            {Object.entries(pages).map(([from,links],a)=>links.map(to=>{
              const b=Object.keys(pages).indexOf(to);
              const path:Record<string,string>={
                "0-1":"M120 100 Q135 38 160 38","0-2":"M120 111H160","0-3":"M120 122 Q135 184 160 184",
                "1-5":"M278 38H320","2-5":"M278 103 Q310 92 320 53","2-0":"M160 129 Q140 168 120 129",
                "3-4":"M278 184H320","4-1":"M380 160 Q384 80 275 56"
              };
              return <path key={to} d={path[a+"-"+b]} stroke={from===filter?"#72efd3":"#738ca8"} strokeWidth={from===filter?3:1.7} fill="none" markerEnd="url(#tip)"/>;
            }))}
          </svg>
          {Object.keys(pages).map((key,i)=>{
          const history=stats.activity.filter(e=>e.key===key);
          const latest=history.at(-1);
          const count=history.filter(e=>e.action==="finished").length;
          const [x,y]=[[62,111],[220,38],[220,111],[220,184],[380,184],[380,38]][i];
          const label=latest?.action==="skipped"?(count?"Fetched · duplicate skipped":"Duplicate skipped"):latest?.action??"undiscovered";
          return <button key={key} title={key} aria-label={key+" · "+label} data-state={count && latest?.action==="skipped"?"finished":latest?.action} style={{left:x/440*100+"%",top:y/222*100+"%"}} aria-pressed={filter===key} onClick={()=>select(filter===key?"":key)}>
            {key}<small>{label}{count>1?" · "+count+" visits":""}</small>
          </button>;
        })}</div>
        <small>{filter?filter+" → "+(pages[filter].join(", ")||"no links"):"Seed → docs.test/ · Two websites · Four-hop safety limit"}</small>
      </div>
      <div>
        <div className={s.head}><b>Fetch log · {filter && filter+" · "}{stats.elapsedMs} ms</b>{filter&&<button onClick={()=>select("")}>Show all</button>}</div>
        <div className={s.log} tabIndex={0}>
          {!events.length && <p>{running?"Waiting for work…":"Run for a six-second crawl."}</p>}
          {events.map((e,i)=><div key={events.length-i}><span>{e.ms} ms</span><span>{e.key}{e.parent && <small> ← {e.parent}</small>}</span><span>{e.node} · {e.action}{e.attempt?" #"+e.attempt:""}</span></div>)}
        </div>
      </div>
    </div>
    <small>Accepted counts processed discoveries, including skipped URLs. Only finished pages count toward coverage. Times are simulated.</small>
  </section>;
}

const steps=lessons.map((lesson,i)=>({
  title:lesson.title,detail:lesson.detail,profile:0,
  workspace:{
    challenge:crawler(i+1),experiments:[lesson],
    panel:(props:RequestPanelProps)=><Monitor {...props} stage={i+1}/>,
    starterPositions:{seed:[0,150],frontier:[225,150],jobs:[460,150],fetch:[695,150],pace:[460,0],seen:[460,300]} as Record<string,[number,number]>
  }
}));

export default function Page(){
  return <Playground architectureFirst course={learning} {...steps[0].workspace} progression={{steps,note:"Each scenario keeps its layout. Run again clears the queue and seen URLs."}}
    siblings={[{href:"/playground/url-shortener",label:"URL shortener"},{href:"/playground/notifications",label:"Notification system"},{href:"/playground/rate-limiter",label:"Rate limiter"},{href:"/playground/pastebin",label:"Pastebin"}]}/>;
}
