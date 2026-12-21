"use client";
import {learning} from "./learning";

import {useEffect,useState} from "react";
import {Playground,type RequestPanelProps} from "@/components/simulator/Playground";
import {distributedLimiter,policies,rateLimiter} from "@/simulation/challenges";
import {quotaGoals,rateReport} from "@/simulation/rateReport";
import type {CheckEvent} from "@/simulation/quota";
import type {Trace} from "@/simulation/engine";
import {experiments} from "./experiments";
import s from "./rate.module.css";

function Budget({checks,event,now}:{checks:CheckEvent[];event:CheckEvent;now:number}){
  const token=event.policy==="token";
  const fixed=event.policy==="fixed";
  const size=token?event.burst:event.limit;
  const start=fixed?Math.floor(event.ms/event.window)*event.window:event.ms-event.window;
  const exact=token?Math.min(size,event.balance+Math.max(0,now-event.ms)*event.limit/event.window):event.remaining;
  const span=Math.max(1,Math.min(event.ms,token?1000:event.window));
  const recent=checks.filter(e=>e.key===event.key && e.ms<=event.ms && e.ms>=event.ms-span);
  return <section className={s.budget} aria-label="Allowance visualization">
    <div><b>{event.key} · {event.node}</b> · {Math.floor(exact)} / {size} {token?"tokens at "+now+" ms":"left at this check"}
      <div className={s.tokens}>{Array.from({length:Math.min(24,size)},(_,i)=>
        <i key={i}><span style={{width:100*Math.max(0,Math.min(1,exact-i))+"%"}}/></i>)}</div>
      <small>{size>24?"First 24 shown. ":""}{token?"One token every "+(event.window/event.limit).toFixed(1)+" ms. Advance time to refill.":fixed?"Resets at "+(start+event.window)+" ms.":"Each approval counts for "+event.window+" ms."}</small>
    </div>
    <div>
      <small>{event.ms-span}–{event.ms} ms · {token?"recent checks":fixed?"gold line resets the budget":"shaded rolling window"}</small>
      <div className={s.axis}>
        {!token && <i style={{left:Math.max(0,100*(1-(event.ms-start)/span))+"%"}}/>}
        {recent.map((e,i)=><span key={i} data-pass={e.allowed} title={e.ms+" ms · "+e.node}
          style={{left:100*(1-(event.ms-e.ms)/span)+"%"}}/>)}
      </div>
      <small>Green marks passed. Orange marks received 429, an intentional limit.</small>
    </div>
  </section>;
}

function Panel({guided,stats,profile,sources,running,send,elapse,highlight,revision}:RequestPanelProps){
  const [source,choose]=useState("");
  const origin=sources.includes(source)?source:sources[0];
  const [selected,pick]=useState<number>();
  const [manual,remember]=useState<{trace:Trace;revision:number;client:string}>();
  const [index,seek]=useState(0);
  const trace=manual?.revision===revision?manual.trace:undefined;
  const hop=trace?.steps[index];
  const result=trace?.result;
  const response=result?.ok?"200 OK":result?.ok===false && result.reason==="rate-limited"?"429 Too Many Requests":"Service error";
  useEffect(()=>{
    if(!trace || !hop) return;
    highlight({...hop,status:hop.failure?response:undefined});
    if(index+1<trace.steps.length){
      const timer=setTimeout(()=>seek(index+1),230);
      return ()=>clearTimeout(timer);
    }
  },[trace,hop,index,highlight,response]);
  function request(client:string){
    if(!origin) return;
    pick(undefined);
    remember({trace:send(origin,{type:"access",key:client,strategy:policies[profile]}),revision,client});
    seek(0);
  }
  const report=rateReport(stats,profile);
  const log=stats.checks!;
  const checks=log.recent;
  const focus=selected??checks.length-1;
  const event=checks[focus];
  const title=rateLimiter.workloads?.[profile-1]?.description??rateLimiter.description;
  const fmt=(ms:number)=>(ms/1000).toFixed(3)+" s";
  return <section className={s.panel} aria-label="Rate limit decisions">
    <p>{guided && profile===3?"Alice alternates between two servers. Her plan allows ten requests in any second.":title}</p>
    <small>{!sources.length && "Choose Starter. "}Run to send three pairs of bursts around 1, 3 and 5 seconds. Each burst lasts 100 ms. The last 0.5 s lets waiting requests finish.</small>
    <div className={s.metrics}>
      <div><small>200 · Allowed</small><b>{stats.successes}</b></div>
      <div><small>429 · Limited</small><b>{report.limited}</b></div>
      <div><small>Service errors</small><b>{report.errors}</b></div>
      <div><small>Alice’s busiest 1 s</small><b>{report.peak}</b></div>
    </div>
    <div className={s.legend}><b>Quota decisions</b><span>✓ Allowed</span><span>× Limited</span><small>Latest 60 · select a check</small></div>
    <div className={s.timeline}>
      {Array.from({length:60},(_,i)=>{
        const v=checks[i];
        if(!v) return <i key={i}/>;
        const label=`Check ${i+1} · ${v.key} at ${fmt(v.ms)} · ${v.allowed?"Allowed":"Limited"}`;
        return <button key={i} data-ok={v.allowed} aria-label={label} title={label} aria-pressed={focus===i}
          onClick={()=>pick(i)}>{v.allowed?"✓":"×"}</button>;
      })}
    </div>
    {event && <Budget event={event} checks={checks.slice(0,focus+1)} now={selected===undefined?stats.elapsedMs:event.ms}/>}
    {profile===3 && <div className={s.actions}>{log.routes.map(r=>{
      const last=checks.findLast(e=>e.node===r.node);
      return <b key={r.node}>{r.apps.join(" + ")} → {r.node} · {last?.remaining??"—"} left at last check</b>;
    })}</div>}
    <div className={s.readout}>
      {event?<><b>{fmt(event.ms)} · {event.key}</b> {event.app} → {event.node} · {event.allowed?"200 OK":"429 Too Many Requests"} · {event.remaining} {event.policy==="token"?"whole tokens":"requests"} left
        {!event.allowed && <> · Retry after {event.retryMs} ms</>}
        {selected!==undefined && <button onClick={()=>pick(undefined)}>Follow latest</button>}</>:
        "Each check appears here when a limiter makes a decision."}
    </div>
    {log.routes.length>0 && <small>Checked by · {log.routes.map(r=>r.apps.join(" + ")+" → "+r.node).join("   |   ")}</small>}
    <p className={s.goal} data-review={report.done&&!report.passed} role="status">
      {manual?"Manual exploration · Reset run for a clean timed attempt.":report.done?
        report.passed?"Goal met · "+quotaGoals[profile]:guided && !report.errors?"Review run · Compare the allowance and busiest second with your goal. Get a hint if needed.":"Review run · "+report.feedback:
        guided && profile===3?"Goal · Both apps active, 30 of 60 allowed, peak at most 10/s.":"Goal · "+quotaGoals[profile]}
    </p>
    <details open={guided&&profile===1}>
      <summary>Try a request · Alice and Bob</summary>
      <small>Use two clients to compare allowances. Sending pauses traffic. Reset run to clear counters and replay the timed workload.</small>
      <div className={s.actions}>
        {sources.length>1 && <select aria-label="Request source" value={origin} onChange={e=>choose(e.target.value)}>
          {sources.map(id=><option key={id}>{id}</option>)}
        </select>}
        {["Alice","Bob"].map(client=><button key={client} disabled={!origin||report.done} onClick={()=>request(client)}>Send as {client}</button>)}
        {[100,1000].map(ms=><button key={ms} disabled={running||report.done} onClick={()=>{
          elapse(Math.min(ms,6500-stats.elapsedMs));pick(undefined);
        }}>Advance {ms===100?"100 ms":"1 s"}</button>)}
      </div>
      {trace && manual && <p>{manual.client} · {response} · {trace.elapsedMs} ms · {trace.steps.map(h=>h.node).filter((id,i,a)=>id!==a[i-1]).join(" → ")}</p>}
      {log.clients.map(c=><p key={c.key}>{c.key} · {c.allowed} allowed · {c.denied} limited · peak {c.peak}/s</p>)}
    </details>
  </section>;
}

const shared={
  challenge:distributedLimiter,panel:Panel,experiments,
  starterPositions:{clients:[0,100],router:[225,100],east:[460,10],west:[460,200],counterA:[695,10],counterB:[695,200]} as Record<string,[number,number]>,
};
const steps=experiments.map((e,i)=>({
  title:e.title,profile:i,detail:["Clock resets","Burst capacity","Rolling limit","Two servers"][i],
  workspace:i===3?shared:undefined,
}));
export default function Page(){
  return <Playground architectureFirst course={learning} challenge={rateLimiter} panel={Panel} experiments={experiments}
    progression={{steps,note:"Scenarios 1–3 share your wiring. Scenario 4 keeps its own two-server layout."}}
    original="/labs/rate-limiter" siblings={[{href:"/playground/web-crawler",label:"Web crawler"},{href:"/playground/pastebin",label:"Pastebin"},{href:"/playground/url-shortener",label:"URL shortener"},{href:"/playground/notifications",label:"Notification system"}]}/>;
}
