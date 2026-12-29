"use client";
import {learning} from "./learning";

import {useRef,useState} from "react";
import {Playground,type RequestPanelProps} from "@/components/simulator/Playground";
import {notifications} from "@/simulation/challenges";
import {deliveryReport} from "@/simulation/deliveryReport";
import type {Fault} from "@/simulation/types";
import {experiments} from "./experiments";
import {intake} from "./Intake";
import s from "./delivery.module.css";

const fmt=(n:number)=>n.toLocaleString("en-US",{maximumFractionDigits:1});
const steps=[{title:"Simple intake",detail:"Store in inbox",workspace:intake,profile:0},...experiments.map((e,i)=>({
  title:e.title,profile:i,guidedProfile:i===3?4:undefined,detail:["1,000/s","10× for 1 s","25% capacity","2 s outage"][i]
}))];

function Delivery({guided,stats,profile,running,send,sources,elapse}:RequestPanelProps){
  const [message,edit]=useState("Your order is ready");
  const [source,choose]=useState("");
  const [fault,setFault]=useState<Fault|"">("");
  const [receipt,show]=useState<{key:string;text:string}>();
  const serial=useRef(0);
  const origin=sources.includes(source)?source:sources[0];
  const r=deliveryReport(stats,profile);
  const queues=Object.entries(stats.metrics).flatMap(([id,n])=>n.broker?[{id,...n.broker}]:[]).concat(stats.retired);
  const log=queues.flatMap(q=>q.log.map(item=>({...item,queue:q.id}))).sort((a,b)=>b.ms-a.ms);
  const letters=queues.flatMap(q=>q.letters.map(item=>({...item,queue:q.id}))).sort((a,b)=>b.ms-a.ms);
  const inbox=queues.flatMap(q=>q.inbox).sort((a,b)=>b.ms-a.ms).slice(0,20);
  const timeline=queues.flatMap(q=>q.manualLog.map(e=>({...e,queue:q.id}))).filter(e=>e.key===receipt?.key).reverse().sort((a,b)=>a.ms-b.ms);
  const latest=timeline.at(-1);
  const received=inbox.some(m=>m.key===receipt?.key);
  const seconds=stats.elapsedMs/1000;
  const stage=!sources.length?"Load Starter or build a path":r.done?r.issues.length?"Review run":guided?"Run complete":"Goal met":
    seconds>=12?"Draining":!running?seconds?"Paused":"Ready":
    profile===1&&seconds>=2&&seconds<3?"Burst":profile===3&&seconds>=3&&seconds<5?"Worker outage":"Accepting";
  return <section className={s.lab} aria-label="Delivery results">
    {(profile===0 || !!receipt) && <div className={s.mail}>
      <div><b>Manual delivery</b>
        <div className={s.route}>
          {["Accepted","Processing","Received"].map((label,i)=><span key={label} data-lit={i===2?received:i===1?timeline.some(e=>e.worker):!!latest}>{label}</span>)}
        </div>
        <small>{latest?latest.key+" · "+latest.reason+(latest.attempts?" · attempt "+latest.attempts:" · waiting for worker"):"Publish one message, then advance the clock to follow it."}</small>
        {received && latest?.reason.includes("lost") && <p>The recipient already has this message. The worker is waiting to confirm it.</p>}
      </div>
      <div><b>Simulated recipient inbox</b>
        {!inbox.length && <p>No manual deliveries yet.</p>}
        {inbox.map((e,i)=><p key={e.key+"-"+i}>{e.value} <small>· {e.key} · {e.ms} ms</small></p>)}
      </div>
    </div>}
    <p>{guided && profile===2?"Messages arrive at 1,000/s. Workers run at 25% speed.":notifications.workloads?.[profile-1]?.description??notifications.description}
      {profile===3 && " Every 1,000 messages include nine temporary errors, one lost acknowledgement and one permanent failure."}</p>
    <small>Run for 12 s of traffic + 2 s to drain.</small>
    <div className={s.dashboard}>
      <div>
        <div className={s.row}><b>{stage}</b><span>{fmt(seconds)} / 14 s</span></div>
        <div className={s.graph} role="img" aria-label={"Ready queue by time. Peak sampled depth "+r.peak}>
          {stats.historyPoints.map((point,i)=><i key={point.ms}
            style={{height:100*point.ready/Math.max(1,r.peak)+"%"}}
            title={`${point.ms/1000}s · ${point.ready} ready · ${point.arrivals} submissions`}
            data-busy={point.ready>0} data-drain={i>=120}/>)}
        </div>
        <div className={s.row}><small>Ready queue · 100 ms samples</small><small>Peak {fmt(r.peak)}</small></div>
      </div>
      <div className={s.tiles}>
        {([[profile>=3?"Confirmed":"Delivered",r.delivered],["Ready",r.ready],["Leased",r.active],["Retry wait",r.waiting],
          ["Retries scheduled",r.retrying],["Dead letters",r.dead]] as const).map(([label,n])=>
          <div key={label}><small>{label}</small><strong>{fmt(n)}</strong></div>)}
      </div>
    </div>
    <div className={s.waiting} aria-label="Messages waiting for workers">
      <span>Waiting · {fmt(r.ready)}</span>
      {Array.from({length:20},(_,i)=><i key={i} data-busy={i<Math.min(r.ready,20)}/>)}
      {r.ready>20 && <small>+{fmt(r.ready-20)}</small>}
      <span>→ {fmt(r.active)} leased to workers</span>
    </div>
    <div className={s.facts}>
      <span>Last 1 s · {fmt(r.lastSecond)} delivered</span>
      <span>Mean delivery · {r.mean===null?"—":fmt(r.mean)+" ms"}</span>
      <span>Oldest unfinished · {fmt(r.oldest)} ms</span>
      <span>{fmt(r.attempts)} attempts</span>
      {profile>=3 && <><span>{fmt(r.receipts)} inbox copies</span><span>{fmt(r.duplicateDeliveries)} extra copies delivered</span></>}
      <span>{fmt(r.duplicateCount)} duplicates prevented</span>
      {r.drainMs!==null && <span>Ready queue cleared {fmt(r.drainMs/1000)} s after burst</span>}
    </div>
    <div className={s.goal} data-failed={r.done && !!r.issues.length} role="status">
      {receipt?"Manual exploration · The recipient inbox shows actual deliveries. Reset run before the timed test.":r.done?r.issues.length?r.issues.join(" "):`${guided?"Run complete":"Goal met"} · ${fmt(r.delivered)} confirmed, ${profile===4?fmt(r.duplicateDeliveries)+" extra copies":fmt(r.dead)+" permanent failures isolated"}. No unfinished work.`:
        <>Goal · Accept at least {fmt(r.goal)} messages with zero rejections. {profile===4?"Confirm every notification with no extra copies.":profile===3?"Recover interrupted work, suppress duplicates and isolate permanent failures.":"Deliver all by 14 s."}</>}
    </div>
    <div className={s.details}>
      <details open={guided&&profile===0}>
        <summary>Try one message</summary>
        <small>Local simulation. Publishing pauses the run. Reset before a timed attempt.</small>
        <form onSubmit={e=>{
          e.preventDefault();
          if(!origin||!message.trim()) return;
          const key="sample-"+(++serial.current);
          const trace=send(origin,{type:"publish",key,value:message.trim(),fault:fault||undefined});
          show({key,text:key+" · "+trace.steps.filter(step=>["publish","route","enqueue"].includes(step.action)).map(step=>step.node).join(" → ")+
            (trace.result?.ok?" · Accepted in "+trace.elapsedMs+" ms":" · "+trace.result?.reason)});
        }}>
          {sources.length>1 && <select aria-label="Request source" value={origin} onChange={e=>choose(e.target.value)}>
            {sources.map(id=><option key={id}>{id}</option>)}
          </select>}
          <input aria-label="Notification message" maxLength={240} value={message} onChange={e=>edit(e.target.value)}/>
          <select aria-label="Delivery behavior" value={fault} onChange={e=>setFault(e.target.value as Fault|"")}>
            <option value="">Normal delivery</option><option value="temporary">Temporary error</option>
            <option value="permanent">Permanent failure</option><option value="lost-ack">Lost acknowledgement</option>
          </select>
          <button disabled={!origin||!message.trim()||r.done}>Publish</button>
          {[25,1000].map(ms=><button type="button" key={ms} disabled={running||r.done} onClick={()=>elapse(Math.min(ms,14000-stats.elapsedMs))}>
            Advance {ms===25?"25 ms":"1 s"}</button>)}
        </form>
        {receipt && <><p>{receipt.text}</p>
          <ol aria-label="Message timeline">{timeline.map((item,i)=>
            <li key={i}>{item.ms} ms · {item.worker??item.queue} · {item.reason}{item.attempts>0 && " · attempt "+item.attempts}</li>)}</ol>
          {!!r.remaining && <small>Advance time to let connected workers process waiting messages.</small>}
        </>}
      </details>
      <details>
        <summary>Message history &amp; dead letters ({fmt(r.dead)})</summary>
        <small>Recent manual steps, errors and retries. Each queue keeps its own dead-letter list.</small>
        {[{title:"Dead letters",events:letters},{title:"Recent events",events:log}].map(group=>
          <div key={group.title}><b>{group.title} · latest 20</b>
            {!group.events.length && <p>Empty</p>}
            <ol>{group.events.slice(0,20).map((entry,i)=>
              <li key={i}>{entry.ms} ms · {entry.queue} {entry.worker && "→ "+entry.worker} · {entry.key} · attempt {entry.attempts} · {entry.reason} · {entry.value}</li>)}</ol>
          </div>)}
      </details>
    </div>
    <small>Ready means waiting. Leased means a worker has claimed the message. Dead letters have exhausted their attempts.</small>
      <details><summary>Queue settings explained</summary><small>Buffer slots include ready, leased and retrying messages. Publish wait limits requests awaiting queue admission. Prefetch reserves extra messages at a worker. Max attempts includes the first try.</small></details>
  </section>;
}

const notes=[...experiments,{
  id:"lost-reply",title:"Lost confirmations",
  predict:"Can a message arrive even when the worker gets no reply?",
  steps:["Run and watch the reply disappear.","Compare the two IDs on each send.","Choose what the recipient remembers and run again."],
  watch:"The worker stays online. The inbox receives the first copy before the reply is lost.",
  explanation:"A retry has a new attempt ID but the notification ID stays the same. Saving that ID with the inbox copy lets the recipient confirm a retry without repeating the delivery."
}];

export default function Page(){
  return <Playground architectureFirst course={learning} challenge={notifications} panel={Delivery} experiments={notes}
    progression={{steps,note:"The first scenario keeps its own layout. The remaining scenarios share your wiring."}}
    siblings={[{href:"/playground/web-crawler",label:"Web crawler"},{href:"/playground/pastebin",label:"Pastebin"},{href:"/playground/url-shortener",label:"URL shortener"},{href:"/playground/rate-limiter",label:"Rate limiter"}]}/>;
}
