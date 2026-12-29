"use client";

import Link from "next/link";
import {useEffect,useState} from "react";
import {Database,Server,RotateCcw,ArrowRight} from "lucide-react";
import {createRun,initial,limit,type Frame,type Stage} from "@/simulation/bottlenecks";
import s from "./page.module.css";

const fmt=(n:number)=>n.toLocaleString("en-US");
const names={app:"App server",db:"Database"};
function start(){
  const run=createRun();
  return {run,f:run.tick(),before:null as Frame|null,playing:false};
}

function explain(f:Frame,before:Frame|null){
  const {app,db,rate}=f.config;
  const waiting=f.app.waiting+f.db.waiting;
  if(rate>Math.min(app,db)){
    if(app===db)return "Both stages have the same limit. The app holds back new arrivals. If it sends more, can the database keep up?";
    const id=app<db?"app":"db";
    const other=id==="app"?"db":"app";
    const upgraded=before && before.config[other]<f.config[other];
    const moved=upgraded && before.config[other]<before.config[id];
    const wrong=upgraded && !moved;
    return <>{wrong?<b>That upgrade left the limit unchanged. </b>:moved?<b>The bottleneck moved. </b>:null}
      The {id==="app"?"app":"database"} can start only {fmt(f.config[id])} requests each second.
      {" "}{id==="app"?"The database can only look up links the app sends it.":"The app can send lookups faster than the database can start them."}
      {f.errors>0?" A full line turns extra visitors away.":""}</>;
  }
  if(waiting)return Math.min(app,db)===rate?
    "New clicks use all available capacity. The old line needs spare capacity to shrink.":
    "Both stages have room for new clicks. Older requests still need to finish, so replies can outnumber new clicks. Watch both lines drain.";
  if(f.replies!==rate||f.errors||f.latency!==100)return "The lines are clear. Give the last requests another second to finish and watch the average wait settle.";
  if(rate===2000)return <><b>All 2,000 visitors per second are getting replies.</b> Both stages keep up. Lower one capacity at a time to see which line forms.</>;
  if(rate===1200)return "All 1,200 clicks get replies each second. The original database can already handle 1,500/s. Try 2,000/s next.";
  return "Every click gets a reply. Try 2,000 clicks per second. Where will people start waiting?";
}

export default function Bottlenecks(){
  const [state,set]=useState(start);
  const {run,f,before,playing}=state;
  const {config}=f;
  useEffect(()=>{
    if(!playing)return;
    const timer=setInterval(()=>{
      const next=run.tick();
      set(old=>old.run===run?{...old,f:next}:old);
    },1000);
    return ()=>clearInterval(timer);
  },[playing,run,before]);
  function change(key:Stage|"rate",value:number){
    if(config[key]===value)return;
    run.edit({...config,[key]:value});
    set({...state,before:f,f:run.tick(),playing:true});
  }
  function component(id:Stage){
    const n=f[id], upgraded=config[id]>initial[id];
    const Icon=id==="app"?Server:Database;
    return <article className={s.card} data-busy={n.waiting>0}>
      <h2><Icon size={20}/>{names[id]}</h2>
      <p>{id==="app"?"Asks where /summer points":"Looks up the saved link"}</p>
      <div className={s.line}><strong>{fmt(n.waiting)} waiting</strong>
        <small>{n.change? (n.change>0?"+":"−")+fmt(Math.abs(n.change))+" this second":n.rejected?fmt(n.rejected)+" rejected":"No change"}</small></div>
      <div className={s.track}><div style={{width:n.waiting/limit*100+"%"}}/></div>
      <div className={s.line}><span>Started / capacity</span><b>{fmt(n.started)} / {fmt(config[id])} per sec</b></div>
      <button onClick={()=>change(id,upgraded?initial[id]:2500)} aria-label={(upgraded?"Restore ":"Upgrade ")+names[id]}>
        {upgraded?"Restore":"Upgrade"} to {fmt(upgraded?initial[id]:2500)}/s</button>
    </article>;
  }
  return <div className={s.page}>
    <Link href="/roadmap#concept-3">← Roadmap</Link> <small> / Foundations · 03</small>
    <h1>Bottlenecks &amp; capacity</h1>
    <p>Yesterday, 800 people opened <b>sf.test/summer</b> every second. Today the link goes viral. Can you serve <b>2,000/s</b> without a line?</p>
    <section className={s.board}>
      <div className={s.toolbar}><b>Clicks per second</b>
        {[800,1200,2000].map(rate=><button key={rate} aria-pressed={rate===config.rate} onClick={()=>change("rate",rate)}>{fmt(rate)}/s</button>)}
        <button className={s.reset} onClick={()=>set(start())}><RotateCcw size={14}/> Reset</button>
      </div>
      <div className={s.flow}>{component("app")}<ArrowRight aria-hidden/>{component("db")}</div>
      <div className={s.metrics}>
        <div>Replies finished<strong>{fmt(f.replies)}/s</strong></div>
        <div>Avg. wait<strong>{f.latency===null?"—":fmt(f.latency)+" ms"}</strong></div>
        <div>Rejected<strong>{fmt(f.errors)}/s</strong></div>
      </div>
      <div className={s.note}>
        {before&&<small>Before your last change · {fmt(before.replies)} replies/s · {fmt(before.app.waiting+before.db.waiting)} waiting</small>}
        <div>{explain(f,before)}</div>
      </div>
      <div className={s.toolbar}>
        <button onClick={()=>set({...state,playing:!playing})}>{playing?"Pause":"Run"}</button>
        <button onClick={()=>set({...state,playing:false,f:run.tick()})}>+1 second</button>
        <small>Second {f.second} · {playing?"Running":"Paused"} · Changes resume traffic</small>
      </div>
    </section>
    <details><summary>What makes a bottleneck?</summary>
      <p>Capacity is how much work a component can start per second. Every click needs one app request and one database lookup. The stage with the lower capacity sets the highest rate both can sustain. That limit is the bottleneck.</p>
      <p>Each line holds {fmt(limit)} waiting requests. When it fills, extra requests fail. Replies are redirects back to visitors. Their average wait includes both lines and 100 ms of processing. The simulation starts with traffic already flowing.</p>
    </details>
    <details><summary>Try another experiment</summary>
      <p>Reset, choose 1,200/s and upgrade only the app. Once the line clears, raise traffic to 2,000/s. Which stage runs out of room now?</p>
    </details>
    <nav><Link href="/experiments/throughput">← Latency &amp; throughput</Link><Link href="/experiments/scaling">Next · Vertical vs horizontal scaling →</Link></nav>
  </div>;
}
