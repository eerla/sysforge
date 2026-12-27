"use client";
import {useEffect,useMemo,useState} from "react";
import {Pause, Play, RotateCcw} from "lucide-react";
import type { RequestPanelProps } from "@/components/simulator/Playground";
import type { Trace } from "@/simulation/engine";
import {learning} from "./learning";
import {experiments} from "./experiments";
import {Playground} from "@/components/simulator/Playground";
import {searchAutocomplete} from "@/simulation/searchAutocomplete";
import s from "./search.module.css";



const starterPositions={users:[0,180],feed:[260,180],feeds:[520,80],database:[520,280],fanout:[780,120],fanoutWorker:[780,240]} as Record<string,[number,number]>;

const captions: Record<string,string> = {
  route:"Forward request", put:"Write post/feed", get:"Read feed", hit:"Cache hit", miss:"Cache miss", delete:"Invalidate cache", invalidated:"Cache invalidated", enqueue:"Queue fan-out job", accepted:"Fan-out queued", reply:"Return to app", success:"Success", processed:"Processed", failure:"Failed", "error-return":"Error returned", "client-error":"Request failed", coordinate:"Coordinate", stored:"Stored",
};

function tracePath(trace: Trace) {
  const path:string[]=[];
  for (const step of trace.steps) {
    if (step.action==="route") {
      if (step.from && path.at(-1)!==step.from) path.push(step.from);
      if (path.at(-1)!==step.node) path.push(step.node);
    } else if (["stored","accepted","hit","miss","invalidated"].includes(step.action)) {
      if (path.at(-1)!==step.node) path.push(step.node);
    }
  }
  return path;
}

function buttonStyle(disabled:boolean){
  return {background:disabled?"#3a4a5f":"#78e5c7",color:disabled?"#8a9aae":"#092724",border:"none",borderRadius:"7px",padding:"8px 14px",fontSize:"13px",fontWeight:"600",cursor:disabled?"not-allowed":"pointer" as const};
}

function NewsPanel({guided,stats,running,send,highlight,elapse}:RequestPanelProps){
  const [actions,setActions]=useState<{label:string;status:string;path:string[]}[]>([]);
  const [last,setLast]=useState<Trace>();
  const [index,seek]=useState(0);
  const [playing,play]=useState(false);
  const [showAll,setShowAll]=useState(false);
  const [counter,setCounter]=useState(0);

  const cache=stats.metrics.feeds;
  const queue=stats.metrics.fanout?.broker;
  const worker=stats.metrics.fanoutWorker;
  const events=stats.activity.slice().reverse();
  const done=stats.elapsedMs>=12000;
  const mission={goal:"Upload, download, and sync files.",hints:["",""]};
  const steps=useMemo(()=>last?.steps??[],[last]);
  const compact = steps.length > 40 && !showAll;

  useEffect(()=>{
    if(!last || !playing || compact) return;
    const timer=setTimeout(()=>{
      if(index+1>=steps.length){play(false);return}
      seek(index+1);
      highlight(steps[index+1]);
    },620);
    return ()=>clearTimeout(timer);
  },[index,playing,last,steps,highlight,compact]);

  const runAction=(label:string, request:{type:string;key:string;value?:string})=>{
    const trace=send("users",request);
    const path=tracePath(trace);
    setActions(prev=>[{label,status:trace.result?.ok?"sent":"failed",path},...prev].slice(0,6));
    setLast(trace);
    seek(0);
    play(!compact);
    highlight(trace.steps[0]);
    setCounter(n=>n+1);
    elapse(500);
  };

  const handlePost=(author:string, mode:"write"|"read", content:string)=>{
    const id=`p-${author}-${counter}`;
    runAction(`Post as ${author} (${mode})`,{type:"post",key:id,value:JSON.stringify({author,content,mode})});
  };
  const handleRead=(user:string)=>{
    runAction(`Read ${user}`,{type:"read",key:user});
  };

  const move=(i:number,auto=false)=>{
    seek(i);
    play(auto);
    if(steps[i]) highlight(steps[i]);
  };

  const hint=stats.failures?"Check rejected requests and connections.":
    (queue?.queued??0)>0?"The fan-out queue has jobs waiting for the worker.":"Check that feed, feeds cache, database and fanout are wired.";

  const bgSent=Math.max(0,stats.successes-actions.filter(a=>a.status==="sent").length);
  const bgFailed=Math.max(0,stats.failures-actions.filter(a=>a.status==="failed").length);

  return <section className={s.monitor} aria-label="News feed monitor">
    <strong role="status" data-warn={done&&stats.failures>0}>
      {done?stats.failures>0?"Run had errors · ":"Feed run complete · ":"Goal · "}
      {mission.goal} {done&&stats.failures>0&&!guided&&hint}
    </strong>
    {!guided && <p>{mission.hints[0]} {mission.hints[1]}</p>}

    <div className={s.numbers}>
      <b>Manual: {actions.filter(a=>a.status==="sent").length} ok · {actions.filter(a=>a.status==="failed").length} failed</b>
      <span>{bgSent} run sent · {bgFailed} run failed</span>
      <span>{cache?.hits??0} cache hits · {cache?.misses??0} misses</span>
      <span>{queue?.queued??0} queued · {queue?.active??0} active</span>
      <span>{queue?.delivered??0} fanned out · {worker?.finished??0} worker done</span>
      {stats.failures>0 && <span>{stats.failures} failed</span>}
    </div>

    <div className={s.controls}>
      <button type="button" onClick={()=>handlePost("alice","write","Hello from Alice")} disabled={running} style={buttonStyle(running)}>Post as Alice (fan-out on write)</button>
      <button type="button" onClick={()=>handlePost("celebrity","write","Fan-out celebrity post")} disabled={running} style={buttonStyle(running)}>Post as Taylor (fan-out on write)</button>
      <button type="button" onClick={()=>handlePost("celebrity","read","Hybrid celebrity post")} disabled={running} style={buttonStyle(running)}>Post as Taylor (fan-out on read)</button>
      <button type="button" onClick={()=>handleRead("bob")} disabled={running} style={buttonStyle(running)}>Read Bob&apos;s timeline</button>
      <button type="button" onClick={()=>handleRead("dave")} disabled={running} style={buttonStyle(running)}>Read Dana&apos;s timeline</button>
      <small style={{color:"#9baac4",fontSize:"12px",marginLeft:"10px"}}>Manual actions are separate from background Run traffic.</small>
    </div>

    <div className={s.grid}>
      <div>
        <small>Activity · users → feed → feeds cache / database / fan-out queue</small>
        <div className={s.log} tabIndex={0}>
          {!events.length && <p>{running?"Processing requests…":"Post or read to watch the path."}</p>}
          {events.map((e,i)=><div key={events.length-i}><span>{e.ms} ms</span><span>{e.key}</span><span>{e.node} · {e.action}{e.attempt?" #"+e.attempt:""}</span></div>)}
        </div>
      </div>
      <div>
        <div className={s.head}><b>Delivery state</b></div>
        <div className={s.tiles}>
          <div><small>Cache hits</small><strong>{cache?.hits??0}</strong></div>
          <div><small>Cache misses</small><strong>{cache?.misses??0}</strong></div>
          <div><small>Fan-out ready</small><strong>{queue?.queued??0}</strong></div>
          <div><small>Being processed</small><strong>{queue?.active??0}</strong></div>
          <div><small>Fanned out</small><strong>{queue?.delivered??0}</strong></div>
          <div><small>Worker done</small><strong>{worker?.finished??0}</strong></div>
          <div><small>Cache evictions</small><strong>{cache?.evictions??0}</strong></div>
          <div><small>Failures</small><strong>{stats.failures}</strong></div>
        </div>
        <div className={s.goal} data-failed={done && stats.failures > 0} role="status">
          {done ? stats.failures > 0 ? "Goal missed · "+stats.failures+" request(s) failed." : "Goal met · reads and writes stayed healthy." : "Goal · "+mission.goal}
        </div>
        {last ? (
          <div className={s.replay}>
            <button aria-label="Replay request" onClick={()=>move(0,true)}><RotateCcw size={14}/></button>
            <button aria-label={playing?"Pause replay":"Play replay"} onClick={()=>move(!playing&&index===steps.length-1?0:index,!playing)}>{playing?<Pause size={14}/>:<Play size={14}/>}</button>
            <button aria-label="Previous step" disabled={index===0} onClick={()=>move(index-1)}>←</button>
            <input type="range" aria-label="Request step" min="0" max={steps.length-1} value={index} onChange={e=>move(+e.target.value)}/>
            <button aria-label="Next step" disabled={index===steps.length-1} onClick={()=>move(index+1)}>→</button>
            <small>{index+1}/{steps.length} · {steps[index].ms} ms</small>
            <b className={steps[index].failure?s.failure:undefined}>{steps[index].node} · {captions[steps[index].action]??steps[index].action}</b>
            <button onClick={()=>move(steps.length-1)}>Show result</button>
            {compact && <button onClick={()=>setShowAll(true)}>Show full trace ({steps.length} steps)</button>}
          </div>
        ) : (
          <div className={s.replay}><small>Post or read to trace that request. Replay controls appear here.</small></div>
        )}
        {compact && <small style={{color:"#9baac4",fontSize:"12px"}}>Trace compacted to {steps.length} steps. The fan-out enqueues repeat queue accepted/reply hops; metrics and the activity log show the aggregate.</small>}
        <details open={guided}>
          <summary>Manual send</summary>
          <small>Post writes the post and the author feed, invalidates the author feed cache, and (in fan-out on write) queues fan-out jobs. Read assembles from the feeds of the authors followed, caching each hot author feed. Fan-out on read skips the queue entirely.</small>
        </details>
      </div>
    </div>

    {actions.length>0 && (
      <div className={s.trace}>
        <div className={s.head}><b>Last request path</b></div>
        <div className={s.traceRows}>
          {actions[0].path.map((node,i)=><div key={i} className={s.hop}>
            <span>{node}</span>{i<actions[0].path.length-1 && <span>→</span>}
          </div>)}
        </div>
        <div className={s.traceDetail}>
          <div><b>{actions[0].label}</b></div>
          <div><b>Status:</b> {actions[0].status}</div>
          {last && <div><b>Result:</b> {last.result?.ok?"ok":"failed"} · {last.steps.length} steps · {last.elapsedMs} ms</div>}
        </div>
      </div>
    )}

    <small>Reads assemble from the source feeds so results stay correct; the fan-out queue models the write-side work a real system would use to prebuild timelines. Times are simulated.</small>
  </section>;
}

export default function Page(){
  return <Playground architectureFirst challenge={searchAutocomplete} panel={NewsPanel} experiments={experiments}
    starterPositions={starterPositions}
    siblings={[{href:"/playground/chat-application",label:"Chat application"},{href:"/playground/web-crawler",label:"Web crawler"},{href:"/playground/url-shortener",label:"URL shortener"},{href:"/playground/notifications",label:"Notification system"},{href:"/playground/rate-limiter",label:"Rate limiter"},{href:"/playground/pastebin",label:"Pastebin"}]}/>;
}
