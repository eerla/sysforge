"use client";
import {useEffect,useMemo,useState} from "react";
import {Pause, Play, RotateCcw} from "lucide-react";
import type { RequestPanelProps } from "@/components/simulator/Playground";
import type { Trace } from "@/simulation/engine";
import {learning} from "./learning";
import {experiments} from "./experiments";
import {Playground} from "@/components/simulator/Playground";
import {chatApp} from "@/simulation/challenges";
import s from "./chat.module.css";

const fmt=(n:number)=>n.toLocaleString("en-US",{maximumFractionDigits:1});

const starterPositions={alice:[0,100],bob:[0,260],chat:[260,180],inbox:[480,120],relay:[480,240],store:[700,180]} as Record<string,[number,number]>;

const captions: Record<string,string> = {
  route:"Forward request", insert:"Insert message", enqueue:"Queue message", get:"Look up message",
  stored:"Message stored", accepted:"Queued", reply:"Return to sender", success:"Delivered", put:"Write message",
  processed:"Delivered notification", "client-error":"Send failed", failure:"Delivery failed", "error-return":"Error returned",
};

function tracePath(trace: Trace) {
  const path:string[]=[];
  for (const step of trace.steps) {
    if (step.action==="route") {
      if (step.from && path.at(-1)!==step.from) path.push(step.from);
      if (path.at(-1)!==step.node) path.push(step.node);
    } else if (step.action==="stored" || step.action==="accepted" || step.action==="processed") {
      if (path.at(-1)!==step.node) path.push(step.node);
    }
  }
  return path;
}

function buttonStyle(disabled:boolean){
  return {background:disabled?"#3a4a5f":"#78e5c7",color:disabled?"#8a9aae":"#092724",border:"none",borderRadius:"7px",padding:"8px 14px",fontSize:"13px",fontWeight:"600",cursor:disabled?"not-allowed":"pointer" as const};
}

function Monitor({guided,stats,running,send,highlight}:RequestPanelProps){
  const [outbox,setOutbox]=useState<{key:string;value:string;path:string[];status:string}[]>([]);
  const [fetchLog,setFetchLog]=useState<{key:string;status:string}[]>([]);
  const [last,setLast]=useState<Trace>();
  const [index,seek]=useState(0);
  const [playing,play]=useState(false);

  const queues=Object.values(stats.metrics).flatMap(m=>m.broker?[m.broker]:[]);
  const queued=queues.reduce((n,q)=>n+q.queued,0);
  const active=queues.reduce((n,q)=>n+q.active,0);
  const dead=queues.reduce((n,q)=>n+q.dead,0)+stats.retired.reduce((n,q)=>n+q.dead,0);
  const storeMetrics=Object.values(stats.metrics).find(m=>m.storage);
  const stored=storeMetrics?.storage?.bytes??0;
  const manualSends=outbox.filter(o=>o.status==="sent").length;
  const manualSendFails=outbox.filter(o=>o.status==="failed").length;
  const manualFetches=fetchLog.filter(f=>f.status==="sent").length;
  const manualFetchFails=fetchLog.filter(f=>f.status==="failed").length;
  const bgSent=Math.max(0,stats.successes-manualSends-manualFetches);
  const bgFailed=Math.max(0,stats.failures-manualSendFails-manualFetchFails);
  const events=stats.activity.slice().reverse();
  const done=stats.elapsedMs>=12000;
  const mission=learning.missions[0];

  const steps=useMemo(()=>last?.steps??[], [last]);

  useEffect(()=>{
    if(!last || !playing) return;
    const timer=setTimeout(()=>{
      if(index+1>=steps.length){play(false);return}
      seek(index+1);
      highlight(steps[index+1]);
    },620);
    return ()=>clearTimeout(timer);
  },[index,playing,last,steps,highlight]);

  const handleSend=()=>{
    const n=outbox.length+1;
    const key="bob";
    const value="Hello Bob ("+n+")";
    const trace=send("alice",{type:"send",key,value,awaitWork:true});
    const path=tracePath(trace);
    setOutbox(prev=>[{key,value,path,status:trace.result?.ok?"sent":"failed"},...prev]);
    setLast(trace);
    seek(0);
    play(true);
    highlight(trace.steps[0]);
  };

  const handleFetch=()=>{
    const trace=send("bob",{type:"fetch",key:"bob"});
    setFetchLog(prev=>[{key:"bob",status:trace.result?.ok?"sent":"failed"},...prev]);
    setLast(trace);
    seek(0);
    play(true);
    highlight(trace.steps[0]);
  };

  const move=(i:number,auto=false)=>{
    seek(i);
    play(auto);
    if(steps[i]) highlight(steps[i]);
  };

  const hint=stats.failures?"Check rejected requests and connections.":
    queued>0?"The inbox has queued messages waiting for the relay to process.":"Check that chat, inbox and relay are wired.";
  const failedTotal=stats.failures;

  return <section className={s.monitor} aria-label="Chat monitor">
    <strong role="status" data-warn={done&&failedTotal>0}>
      {done?failedTotal>0?"Run had errors · ":"Conversation complete · ":"Goal · "}
      {mission.goal} {done&&failedTotal>0&&!guided&&hint}
    </strong>
    {!guided && <p>{mission.hints[0]} {mission.hints[1]}</p>}

    <div className={s.numbers}>
      <b>Manual: {manualSends} sent · {manualFetches} fetched</b>
      <span>{bgSent} run sent · {bgFailed} run failed</span>
      <span>{queued} queued</span>
      <span>{active} processing</span>
      {dead>0 && <span>{dead} dead letters</span>}
      {storeMetrics && <span>{fmt(stored)} B stored</span>}
    </div>

    <div className={s.controls}>
      <button type="button" onClick={handleSend} disabled={running} style={buttonStyle(running)}>
        Send message from Alice
      </button>
      <button type="button" onClick={handleFetch} disabled={running} style={buttonStyle(running)}>
        Fetch messages for Bob
      </button>
      <small style={{color:"#9baac4",fontSize:"12px",marginLeft:"10px"}}>Manual actions are separate from background Run traffic.</small>
    </div>

    <div className={s.grid}>
      <div>
        <small>Conversation · Alice ↔ Bob: chat → store (message) and chat → inbox → relay (async processing)</small>
        <div className={s.log} tabIndex={0}>
          {!events.length && <p>{running?"Relaying messages…":"Send a message to watch the path."}</p>}
          {events.map((e,i)=><div key={events.length-i}><span>{e.ms} ms</span><span>{e.key}</span><span>{e.node} · {e.action}{e.attempt?" #"+e.attempt:""}</span></div>)}
        </div>
      </div>
      <div>
        <div className={s.head}><b>Delivery state</b></div>
        <div className={s.tiles}>
          <div><small>Inbox ready</small><strong>{queued}</strong></div>
          <div><small>Being processed</small><strong>{active}</strong></div>
          <div><small>Stored messages</small><strong>{storeMetrics?.storage?.bytes??0}</strong></div>
          <div><small>Delivery failures</small><strong>{failedTotal}</strong></div>
        </div>
        <div className={s.goal} data-failed={done && failedTotal > 0} role="status">
          {done
            ? failedTotal > 0
              ? "Goal missed · " + failedTotal + " message(s) failed."
              : "Goal met · all messages sent and delivered."
            : "Goal · " + mission.goal}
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
          </div>
        ) : (
          <div className={s.replay}>
            <small>Click &quot;Send message from Alice&quot; or &quot;Fetch messages for Bob&quot; to trace that request. Replay controls appear here.</small>
          </div>
        )}
        <details open={guided}>
          <summary>Manual send</summary>
          <small>Click &quot;Send message from Alice&quot; to trace one message through chat → store (write) and chat → inbox (queue). Then click &quot;Fetch messages for Bob&quot; to read it back. The queue is for async processing by the relay; the store holds the message for fetches.</small>
        </details>
      </div>
    </div>

    {outbox.length>0 && (
      <div className={s.trace}>
        <div className={s.head}><b>Last message path</b></div>
        <div className={s.traceRows}>
          {outbox[0].path.map((node,i)=><div key={i} className={s.hop}>
            <span>{node}</span>{i<outbox[0].path.length-1 && <span>→</span>}
          </div>)}
        </div>
        <div className={s.traceDetail}>
          <div><b>{outbox[0].key}</b>: {outbox[0].value}</div>
          <div><b>Status:</b> {outbox[0].status}</div>
        </div>
      </div>
    )}

    <small>Messages: Alice → chat → store (read by Bob on fetch) and Alice → chat → inbox → relay (async processing). Times are simulated.</small>
  </section>;
}

export default function Page(){
  return <Playground architectureFirst course={learning} challenge={chatApp} panel={Monitor} experiments={experiments}
    starterPositions={starterPositions}
    siblings={[{href:"/playground/web-crawler",label:"Web crawler"},{href:"/playground/url-shortener",label:"URL shortener"},{href:"/playground/notifications",label:"Notification system"},{href:"/playground/rate-limiter",label:"Rate limiter"},{href:"/playground/pastebin",label:"Pastebin"}]}/>;
}
