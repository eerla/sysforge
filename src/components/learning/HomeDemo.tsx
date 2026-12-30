"use client";

import {useEffect, useState} from "react";
import {measureAction} from "./analytics";
import Link from "next/link";
import {ArrowRight, CirclePlay, Database, RotateCcw, Server, Users, X} from "lucide-react";
import {advance, recovered, startDemo, surge, upgrade, type Demo, type Move} from "@/simulation/homeDemo";
import {Walkthrough} from "./Walkthrough";
import s from "./homeDemo.module.css";

const fmt=(n:number)=>n.toLocaleString("en-US");

function explain({frame:f,remaining,before}:Demo){
  if(recovered(f))return "More app capacity cleared the line. Now build this same path from scratch.";
  if(before){
    if(f.db.waiting)return "The app is catching up. The database is briefly queuing older requests.";
    return "The faster app is working through the backlog while new clicks arrive.";
  }
  if(f.config.rate!==surge)return "Visitors click /summer for concert tickets. What if the link goes viral?";
  if(f.config.db===upgrade)return "The faster database still waits for the app. Try upgrading the app next.";
  if(remaining)return "A queue forms when clicks arrive faster than they can be handled. Where is it growing?";
  return "Compare incoming clicks with each capacity. Which upgrade will clear the line?";
}

export function HomeDemo(){
  const [session,setSession]=useState(startDemo);
  const [paused,setPaused]=useState(false);
  useEffect(()=>{
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    const update=()=>{if(motion.matches)setPaused(true)};
    update();
    motion.addEventListener("change",update);
    return ()=>motion.removeEventListener("change",update);
  },[]);
  const [video,setVideo]=useState(false);
  const {run,demo}=session;
  const {frame:f,before,remaining}=demo;
  const done=recovered(f);
  const started=f.config.rate===surge;
  const waiting=f.app.waiting+f.db.waiting;
  const wrong=f.config.db===upgrade;
  const state=done?"Recovered":!started?"Healthy":before?"Catching up":"Overloaded";

  useEffect(()=>{
    if(video || paused || !remaining)return;
    const timer=setTimeout(()=>setSession({run,demo:advance(run,demo)}),850);
    return ()=>clearTimeout(timer);
  },[run,demo,remaining,video,paused]);

  useEffect(()=>{
    if(done)measureAction({name:"demo_recovered"});
  },[done]);

  function act(move:Move){
    if(move==="surge")measureAction({name:"demo_surge_clicked"});
    setSession({run,demo:advance(run,demo,move)});
  }

  const nodes=[
    {name:"Visitors",Icon:Users,rate:f.config.rate,queue:0},
    {name:"App server",Icon:Server,rate:f.config.app,queue:f.app.waiting},
    {name:"Database",Icon:Database,rate:f.config.db,queue:f.db.waiting},
  ];

  return <section className={s.wrap} aria-label="Try a traffic spike">
    {video?<Walkthrough/>:<div className={s.demo} data-busy={waiting>0}>
      <div className={s.top}>
        <strong>Try a traffic spike</strong>
        <div className="flex flex-wrap items-center gap-3">
          {paused && remaining>0 && <button className={s.reset} onClick={()=>setSession({run,demo:advance(run,demo)})}>Step 1s</button>}
          {(paused || remaining>0) && !done && <button className={s.reset} onClick={()=>setPaused(!paused)}>{paused?"Auto-play":"Pause"}</button>}
        <button className={s.reset} disabled={!started} onClick={()=>setSession(startDemo())}>
          <RotateCcw size={14}/> Reset
        </button>
        </div>
      </div>
      <div className={s.flow} data-moving={!!remaining && !paused}>
        {nodes.map(({name,Icon,rate,queue},i)=>
          <div className={s.node} key={name} data-queued={queue>0}>
            <Icon aria-hidden size={22}/>
            <strong>{name}</strong>
            <b>{fmt(rate)}/s</b>
            <span>{i===0?"incoming":queue?fmt(queue)+" waiting":"capacity"}</span>
            {i>0 && <div className={s.queue} aria-hidden="true">
              {Array.from({length:8},(_,index)=>
                <i key={index} data-filled={queue>index*200}/>
              )}
            </div>}
          </div>
        )}
      </div>
      <dl className={s.metrics}>
        <div><dt>Waiting</dt><dd className={s.signal}>{fmt(waiting)}</dd></div>
        <div><dt>Replies/sec</dt><dd>{fmt(f.replies)}</dd></div>
        <div><dt>Avg. response</dt><dd>{f.latency===null?"—":fmt(f.latency)+" ms"}</dd></div>
      </dl>
      <div className={s.feedback} role="status">
        <strong className={s.signal}>{state} · </strong>
        {done && before && <strong>{fmt(before.app.waiting+before.db.waiting)} waiting → 0. </strong>}
        {explain(demo)}
      </div>
      <div className={s.actions}>
        {!started?<button className={s.main} onClick={()=>act("surge")}>Increase traffic to {fmt(surge)}/s <ArrowRight size={16}/></button>
          :done?<Link onClick={()=>measureAction({name:"demo_cta_clicked"})} className={s.main} href="/playground/url-shortener?mission=wire&from=demo">Start Lab 1 — Build your own URL shortener <ArrowRight size={16}/></Link>
          :before?<span>Clearing the queue…</span>
          :<>
            <button disabled={!!remaining} onClick={()=>act("app")}>Upgrade app</button>
            <button disabled={!!remaining || wrong} onClick={()=>act("db")}>{wrong?"Database upgraded":"Upgrade database"}</button>
          </>}
      </div>
    </div>}
    <div className={s.links}>
      <button aria-pressed={video} onClick={()=>setVideo(!video)}>
        {video?<><X size={15}/> Back to demo</>:<><CirclePlay size={16}/> Narrated tour · 30s</>}
      </button>
      <Link href="/experiments/bottlenecks">Full experiment <ArrowRight size={14}/></Link>
    </div>
  </section>;
}
