"use client";

import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import {Monitor,Server,Users,RotateCcw} from "lucide-react";

import {useHistory} from "@/components/learning/history";
import {capacity,queueLimit,trafficRun,type Frame,type Mode,type Settings} from "@/simulation/throughput";
import s from "./throughput.module.css";

const modes={one:"One click",burst:"1,000 at once",steady:"Steady traffic"};
const defaults={rate:800,delay:100};
const fmt=(n:number)=>n.toLocaleString("en-US");
const time=(n?:number|null)=>n==null?"—":fmt(n)+" ms";
const terms={
  Request:["One person asks the server for /summer. The reply tells the browser where to go next.","Try 1,000 at once. Everyone clicks at the same instant."],
  RPS:["Requests per second counts new clicks arriving each second. Imagine the number of callers dialing a help desk.","Try 1,200/s. Can the server answer as quickly as people call?"],
  Throughput:["How many successful replies leave each second? A help desk can answer many callers at once, even when each call takes time.","At 800/s, increase the response time. Wait for the flow to settle. Did the number of replies per second change?"],
  Latency:["How long one person waits from sending a request to getting the reply. A second is 1,000 milliseconds (ms). The average here covers successful replies.","Compare the first and last people in a burst. Both need the same service but one waits in line."],
  Queue:["Like callers on hold, requests wait here for the server to start work. It starts up to 1,000 requests each second and many can be in progress together.","Once a line forms, try exactly 1,000/s. Then lower traffic to 800/s to give the server time to catch up."],
  Errors:["This line has space for 1,000 waiting requests. When it fills, extra arrivals are turned away immediately. Failed requests are excluded from the latency average.","Try 2,000/s, then lower traffic. Watch failures stop before everyone in line has received a reply."]
};
function begin(mode:Mode="one",config=defaults,playing=false){
  const sim=trafficRun(mode,config);
  return {sim,config,frame:sim.view(),playing,before:null as Frame|null};
}

function settled(f:Frame,c:Settings){
  return f.ms>=1000 && c.rate>0 && !f.waiting && !f.failed &&
    f.incoming===c.rate && f.completed===c.rate && f.latency===c.delay &&
    // A request can finish on the millisecond boundary of the sample.
    Math.abs(f.active-c.rate*c.delay/1000)<=1;
}

function QuickCheck({pause}:{pause:()=>void}){
  const [wait,chooseWait]=useState("");
  const [rate,chooseRate]=useState("");
  const passed=wait==="600 ms" && rate==="800/s";
  const {records,unavailable}=useHistory("foundations",passed?["0C"]:[]);
  return <details className={s.panel} onToggle={e=>{if(e.currentTarget.open)pause()}}>
    <summary>Check your understanding {records.foundations?.includes("0C")?"✓":""}</summary>
    <p>People open /summer. Each waits 600 milliseconds for a reply. The server finishes 800 replies every second.</p>
    <fieldset><legend>What is the latency for one visitor?</legend>
      {["600 ms","800 ms"].map(v=><button key={v} aria-pressed={wait===v} onClick={()=>chooseWait(v)}>{v}</button>)}
      <p role="status">{wait && (wait==="600 ms"?"Yes. Latency is one visitor’s wait.":"800 counts replies. Look for the time one visitor waits.")}</p>
    </fieldset>
    <fieldset><legend>If each wait drops to 100 ms and 800 replies still finish every second, what is the throughput?</legend>
      {["100/s","800/s","4,800/s"].map(v=><button key={v} aria-pressed={rate===v} onClick={()=>chooseRate(v)}>{v}</button>)}
      <p role="status">{rate && (rate==="800/s"?"Yes. Each person gets a faster reply, but the same number finish each second.":"Count replies in one second. Several requests can overlap.")}</p>
    </fieldset>
    {passed&&unavailable&&<p>Correct. Progress could not be saved on this device.</p>}
  </details>;
}

function overlap(f:Frame,before:Frame|null,c:Settings){
  if(!settled(f,c))return null;
  if(before && before.latency!==f.latency && before.completed===f.completed)
    return <><b>Same throughput, different wait.</b> One visitor’s wait changed from {time(before.latency)} to {time(f.latency)}. The server still finishes {fmt(f.completed)} replies each second because requests overlap. Requests in progress changed from {before.active} to {f.active}.</>;
  return <>Like a help desk handling many calls at once, this server works on <b>{f.active} requests together</b>. Try {c.delay===600?"100":"600"} ms per request. Will the number of replies per second change?</>;
}
function insight(f:Frame,c:Settings){
  if(f.mode==="one"){
    if(!f.ms)return "Your browser is connected. Send GET /summer and watch how long it takes to get the redirect.";
    if(!f.done)return "The request is in progress. The clock measures the time this person spends waiting for a reply.";
    return "HTTP 302 · The link points to example.com/beach. This click took "+time(f.first)+". What if 1,000 people click together?";
  }
  if(f.mode==="burst"){
    if(!f.done)return "Everyone clicked together. The server starts one request each millisecond. Watch the waiting line shrink as replies come back.";
    return "Same link, different waits. The last person spent "+time((f.latest??0)-(f.first??0))+" longer in line. Try steady traffic to spread the clicks out.";
  }
  if(!c.rate&&!f.active&&!f.waiting&&!f.incoming&&!f.completed)return "No new clicks. Raise incoming traffic to start again.";
  if(f.failed&&c.rate>capacity)return "The line is full. Extra requests fail immediately. Lower traffic below 1,000/s to let the queue drain.";
  if(c.rate>capacity)return fmt(c.rate-capacity)+" more requests arrive each second than the server can start. Watch latency rise before the line fills.";
  if(f.waiting>1)return c.rate===capacity?"The server can keep up with new arrivals, but has no capacity left to shorten the line. Try 800/s.":"The server now has room to catch up. Replies can outnumber new clicks while older requests finish.";
  if(f.ms<1000)return "The first replies take time. Requests already in progress count toward throughput only when they finish.";
  if(f.completed!==c.rate||f.failed)return "The last second includes earlier traffic. Watch the counts settle as those requests finish.";
  return "Arrivals and replies match. Try a slower response time, or raise traffic above 1,000/s. Which change makes a line form?";
}

export default function Throughput(){
  const [state,set]=useState(()=>begin());
  const {sim,config,frame:f,playing}=state;
  const {mode}=f;
  const steady=mode==="steady";
  const single=mode==="one";
  const running=playing&&!f.done;
  const [term,select]=useState<keyof typeof terms>("Latency");
  const dialog=useRef<HTMLDialogElement>(null);

  useEffect(()=>{
    if(!running)return;
    const timer=setInterval(()=>{
      const frame=sim.tick();
      set(old=>old.sim===sim?{...old,frame}:old);
    },steady?100:200);
    return ()=>clearInterval(timer);
  },[running,sim,steady]);
  function adjust(patch:Partial<Settings>){
    const next={...config,...patch};
    sim.edit(next);
    set(old=>({...old,config:next,before:next.rate!==config.rate?null:
      settled(old.frame,old.config)?old.frame:old.before}));
  }
  function step(){
    let frame=f;
    for(let i=0;i<(steady?10:1)&&!frame.done;i++)frame=sim.tick();
    set({...state,frame,playing:false});
  }
  function explain(name:keyof typeof terms){
    set(old=>({...old,playing:false}));
    select(name);
    dialog.current?.showModal();
  }
  const metric=(name:keyof typeof terms,label:string,value:string,alert=false,meaning="")=>
    <button className={s.metric} onClick={()=>explain(name)}><span>{label} ⓘ</span>{meaning&&<small>{meaning}</small>}<strong data-alert={alert}>{value}</strong></button>;
  return <div className={s.page}>
    <Link href="/roadmap#concept-2">← Roadmap</Link> <small> / Foundations · 02</small>
    <h1>Requests, latency & throughput</h1>
    <p>One person opens <b>sf.test/summer</b>. What changes when a thousand people open it together?</p>
    <section className={s.board}>
      <div className={s.tabs}>{(Object.keys(modes) as Mode[]).map(m=>
        <button key={m} aria-pressed={mode===m} onClick={()=>set(begin(m,config,true))}>{modes[m]}</button>)}</div>
      {steady&&<div className={s.settings}>
        <label>Incoming traffic · {fmt(config.rate)}/s<input aria-label="Incoming requests per second" type="range" min={0} max={2000} step={100} value={config.rate} onChange={e=>adjust({rate:+e.target.value})}/></label>
        <div>{[800,1000,1200,2000].map(rate=><button key={rate} aria-pressed={config.rate===rate} onClick={()=>adjust({rate})}>{fmt(rate)}/s</button>)}</div>
      </div>}
      <div className={s.scene} data-running={running}>
        <div className={s.node}>{single?<Monitor/>:<Users/>}<b>{single?"Browser":"Visitors"}</b><small>{steady?fmt(config.rate)+"/s":single?"One click":"1,000 clicks"}</small></div>
        <div className={s.lanes}>
          <div className={s.route} data-on={steady?config.rate>0:!f.done}>GET /summer →</div>
          {!single&&<button className={s.queue} onClick={()=>explain("Queue")}>
            <span>{fmt(f.waiting)} waiting ⓘ</span>
            <span className={s.track}><i style={{width:(100*f.waiting/queueLimit)+"%"}}/></span>
          </button>}
          <div className={s.route} data-on={f.completed>0}>{!f.ms?"← Reply":f.completed?"← 302 Redirect":"Awaiting reply"}</div>
        </div>
        <div className={s.node}><Server/><b>Link server</b><small>{single?"Finds /summer":"Starts 1,000/s"}</small>{!single&&<div className={s.dots} aria-hidden="true">
            {Array.from({length:30},(_,i)=><i key={i} style={{opacity:i*20<f.active?1:0.12}}/>)}
          </div>}
          <small>{f.active} in progress</small>{!single&&<small>1 dot ≈ 20 requests</small>}</div>
      </div>
      <div className={s.metrics} data-steady={steady}>
        {single?<>{metric("Request","Requests sent",fmt(f.arrivals))}{metric("Latency",f.done?"Latency":"Elapsed",time(f.first??f.ms),false,"One visitor’s wait")}<div className={s.metric}>Response<strong>{f.done?"302":f.ms?"Waiting":"Ready"}</strong></div></>:
        steady?<>{metric("RPS","Incoming",fmt(f.incoming)+"/s",false,"Requests arriving")}{metric("Throughput","Throughput",fmt(f.completed)+"/s",false,"Replies finished")}{metric("Latency","Avg. latency",time(f.latency),false,"Wait per visitor")}{metric("Errors","Errors",fmt(f.failed)+"/s",!!f.failed,"Requests rejected")}</>:
        <>{metric("Request","Replies",fmt(f.completed)+" / 1,000")}{metric("Latency","First reply",time(f.first))}{metric("Latency",f.done?"Last reply":"Latest reply",time(f.latest))}</>}
      </div>
      {steady&&<div className={s.delay}><small>{f.ms<1000?"Measuring the first second…":"Measured over the last second"}</small>
        <label>Time per request excluding queue time <select value={config.delay} onChange={e=>adjust({delay:+e.target.value})}>{[100,300,600].map(ms=><option value={ms} key={ms}>{ms} ms</option>)}</select></label></div>}
      <div className={s.note}>{(steady&&overlap(f,state.before,config))||insight(f,config)}</div>
      <div className={s.controls}>
        <button className={s.primary} onClick={()=>f.done?set(begin(mode,config,true)):set({...state,playing:!playing})}>{running?"Pause":f.done?"Replay":!f.ms&&single?"Send one request":"Resume"}</button>
        <button disabled={f.done} onClick={step}>{steady?"+1 second":single?"+20 ms":"+100 ms"}</button>
        <small>{(f.ms/1000).toFixed(2)} s · {steady?"simulated time":"slow motion"}</small>
        <button onClick={()=>set(begin())}><RotateCcw size={14}/> Reset</button>
      </div>
    </section>
    {steady&&<details className={s.panel}>
      <summary>Request totals &amp; last five seconds</summary>
      <p>{fmt(f.arrivals)} sent = {fmt(f.successes)} replies + {fmt(f.active)} in progress + {fmt(f.waiting)} waiting + {fmt(f.failures)} rejected</p>
      <div className={s.scroll}><table><thead><tr>{["Second","Arrived","Replied","Avg. latency","Waiting at end","Rejected"].map(label=><th key={label}>{label}</th>)}</tr></thead>
        <tbody>{f.history.slice(-5).reverse().map(row=><tr key={row.second}><td>{row.second}</td><td>{fmt(row.incoming)}</td><td>{fmt(row.throughput)}</td><td>{time(row.latency)}</td><td>{fmt(row.waiting)}</td><td>{fmt(row.failed)}</td></tr>)}</tbody></table></div>
    </details>}
    <details className={s.panel}><summary>How can so many requests finish in one second?</summary>
      <p>Imagine a help desk with many calls in progress. One call can take a while even when the team finishes hundreds each second. Latency measures one caller’s wait. Throughput counts the team’s replies.</p>
      <p>Here the connection is open and the server starts one lookup per millisecond. Up to 1,000 more can wait. Increasing the time per reply lets more lookups overlap. It leaves the start rate fixed so you can isolate the effect of delay.</p>
      <p>Each mode starts a new run. Changing traffic or delay in steady mode keeps existing work. A redirect ends the measurement, before the browser opens the destination.</p>
    </details>
    <QuickCheck pause={()=>set(old=>({...old,playing:false}))}/>
    <div className={s.footer}><Link href="/experiments/bottlenecks">Next · Bottlenecks & capacity →</Link></div>
    <Link href="/experiments/networking">← Follow a single network request</Link>
    <dialog className={s.guide} ref={dialog} aria-labelledby="term"><h2 id="term">{term}</h2><p>{terms[term][0]}</p><p>{terms[term][1]}</p>
      <button onClick={()=>dialog.current?.close()}>Back to experiment</button></dialog>
  </div>;
}
