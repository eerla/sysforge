"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Link2, Pause, Play, RotateCcw } from "lucide-react";
import type { RequestPanelProps } from "@/components/simulator/Playground";
import { explainFailure } from "./explainFailure";
import type { Trace } from "@/simulation/engine";
import s from "./links.module.css";

const captions: Record<string,string> = {
  coordinate:"Notify peer app", deleted:"Record deleted", absent:"Already empty",
  create:"Submit destination", redirect:"Open short link", update:"Change destination",
  invalidate:"Remove cached copy", route:"Forward request", insert:"Insert unique code",
  get:"Look up code", hit:"Found mapping", miss:"No mapping", put:"Write mapping",
  stored:"Mapping saved", delete:"Delete copy", invalidated:"Cache cleared for this code",
  reply:"Return to app", response:"Send response", success:"Delivered",
};
function withResponses(trace:Trace) {
  const committed=trace.steps.some(h=>h.kind==="database" && ["stored","deleted"].includes(h.action));
  const steps=trace.steps.map((step,i)=>{
    const h={...step,step:i+1,total:trace.steps.length,previous:trace.steps[i-1]?.frame};
    if(!h.failure) return {...h,status:undefined,explanation:undefined};
    const {status,message}=explainFailure(trace,h.failure);
    const client=h.action==="client-error";
    const label=client ? "Client · "+status : h.action==="failure" ? "Operation failed"
      : h.action==="coordination-failed" ? "Cache synchronization failed"
      : h.kind==="app" ? "Dependency failed" : status;
    const warning=committed?" Database changed. Check cached copies before retrying.":"";
    return {...h,status:label,explanation:client?message+warning:undefined};
  });
  return {...trace,steps};
}

function valid(value:string) {
  try {
    const u=new URL(value);
    return ["https:","http:"].includes(u.protocol) && !u.username && !u.password;
  } catch { return false; }
}

const strategies = {
  invalidate:["Database + invalidate caches","Write once, then remove each cached copy. The next open reads the database."],
  database:["Database only","Leave caches untouched. Open the link again to see whether a stale copy is served."],
  refresh:["Database + update caches","Write once, then populate every connected cache with the new destination."],
  ttl:["Wait for TTL","Same write as database only. Advance simulated time to see old copies expire at their own deadlines."],
};
type Strategy = keyof typeof strategies;
type Run = { trace: ReturnType<typeof withResponses>; code:string; type:string; revision:number };
export function LinkConsole({lesson,firstRequest,stats,sources,send,inspect,copies,elapse,highlight,revision,running,trafficKeys,profile}:RequestPanelProps) {
  const [strategy,setStrategy]=useState<Strategy>("invalidate");
  const [confirm,setConfirm]=useState("");
  const [destination,setDestination]=useState("https://example.com/summer-concert");
  const [alias,setAlias]=useState("");
  const [created,remember]=useState<string[]>([]);
  const [source,choose]=useState("");
  const [code,setCode]=useState(()=>sources.some(id=>trafficKeys(id).includes("gig7"))?"gig7":"");
  const [last,setLast]=useState<Run>();
  const [index,seek]=useState(0);
  const [playing,play]=useState(false);
  const [error,warn]=useState("");
  const origin=sources.includes(source)?source:sources[0];
  const targets=origin?trafficKeys(origin):[];

  const steps=last?.trace.steps??[];
  const active=last && code===last.code && revision===last.revision && !running;
  const result=last?.trace.result;
  const replaying=active && index<steps.length-1;
  const records=active ? steps[index].storage??[] : code?copies(code):[];
  const live=copies(code);
  const deadlines=live.flatMap(r=>r.remainingMs===null?[]:[r.remainingMs]);
  const expiry=deadlines.length?Math.min(...deadlines):0;
  const cacheChanges=steps.filter(h=>h.kind==="cache" && ["stored","invalidated","absent"].includes(h.action));

  const changes=cacheChanges.map(h=>h.node+" "+(h.action==="absent"?"already empty":h.action)).join(" · ");

  useEffect(()=>{
    if(!active || !playing || !last) return;
    const timer=setTimeout(()=>{
      if(index+1>=last.trace.steps.length){play(false);return}
      seek(index+1);
      highlight(last.trace.steps[index+1]);
    },620);
    return ()=>clearTimeout(timer);
  },[index,playing,last,highlight,active]);

  function move(i:number,auto=false) {
    seek(i);play(auto);highlight(steps[i]);
  }
  function submit(type:string, selected=code, guidedValue?:string,guidedStrategy="invalidate") {
    setConfirm("");
    const write=type==="create" || type==="update";
    if(write && !valid(guidedValue??destination)) return warn("Enter a complete http or https address without credentials.");
    let key=selected.trim().replace(/^(?:https?:\/\/)?sf\.test\//i,"");
    if(type==="create"){
      key=guidedValue?selected:alias.trim();
      if(!key) {
        let i=created.length+1;
        do { key="s"+(100000+i++).toString(36); } while(inspect(key).length);
      }
    }
    if(!/^[a-zA-Z0-9_-]{1,48}$/.test(key)) return warn("Use a code with 1–48 letters, numbers, underscores or dashes.");
    const trace=withResponses(send(lesson?sources[0]:origin,{type,key,strategy:lesson?guidedStrategy:strategy,value:write?(guidedValue??destination).trim():undefined}));
    if(type==="create" && trace.result?.ok){
      remember([key,...created.filter(k=>k!==key)]);
      setAlias("");
    }
    if(type==="delete" && trace.steps.some(h=>h.action==="deleted")) remember(created.filter(k=>k!==key));
    setCode(key);
    warn("");
    setLast({trace,code:key,type,revision});
    seek(0);play(true);highlight(trace.steps[0]);
  }
  const cacheRead=steps.find(h=>h.action==="get" && h.kind==="cache");
  const read=steps.find(h=>h.kind==="database"&&(h.action==="hit"||h.action==="miss"));
  const role=read&&stats.metrics[read.node]?.group?.role;
  const primary=read&&stats.metrics[read.node]?.group?.primary;
  const stale=role==="Read replica"&&read?.storage?.find(r=>r.id===primary)?.value!==read?.storage?.find(r=>r.id===read.node)?.value;
  const groups=Object.values(stats.metrics).flatMap(m=>m.group?.role==="Primary"?[m.group]:[]);
  const pending=groups.filter(g=>g.pending>0);
  const mismatch=records.some(a=>a.kind==="cache" && a.value!==undefined && !records.some(b=>b.kind==="database"&&stats.metrics[b.id]?.group?.role!=="Read replica"&&a.value===b.value));
  if(lesson){
    const {task,act,display=(id:string)=>id}=lesson;
    const step=steps[index];
    const action=task.action;
    const success=active && result?.ok;
    const hit=steps.find(h=>h.kind==="cache" && h.action==="hit");
    const serving=steps.find(h=>h.kind==="app")?.node;
    const explanation=last?.type==="redirect"?
      [serving && display(serving),hit?"Cache hit · skipped the database":read && display(read.node),cacheRead&&!hit?"Cache miss":"",last?.trace.elapsedMs+" ms"].filter(Boolean).join(" · "):
      last?.type==="create"?"Saved sf.test/"+code:last?.type==="update"?(mismatch?"Database updated. Cached address unchanged.":"New address saved."):"Cached copy cleared";
    return <section className={s.task} aria-label="Guided action">
      {replaying?<div>
        <strong>sf.test/{code} · {last.type==="redirect"?"Follow the lookup":"Follow the change"}</strong>
        <p role="status">{index+1}/{steps.length} · {display(step.node)} · {step.status??captions[step.action]??step.action}</p>
      </div>:<div aria-live="polite">
        {success && <small>{explanation}</small>}
        {active && result && !result.ok && <span role="alert">{steps.at(-1)?.explanation || "Request failed. Check your design in More tools."}</span>}
        <strong>{task.title}</strong>
        <p>{task.why}</p>
      </div>}
      <div className={s.buttons}>
        {replaying ? <>
          <button onClick={()=>move(index,!playing)}>{playing?"Pause replay":"Resume replay"}</button>
          <button onClick={()=>move(steps.length-1)}>Show result</button>
        </>:<>
          {active && <button onClick={()=>move(0,true)}>Replay</button>}
          {task.alternative && <button onClick={()=>{
            const other=task.alternative!.action;
            if("request" in other)submit(other.request,other.key,other.value,other.strategy);
            else act(other);
          }}>{task.alternative.label}</button>}
          <button className={task.alternative?undefined:s.main} draggable={"add" in action}
            onDragStart={event=>{if("add" in action)event.dataTransfer.setData("application/sysforge",action.add)}}
            onClick={()=>{
            if("request" in action)submit(action.request,action.key,action.value);
            else act();
          }}>{task.label}</button>
        </>}
      </div>
    </section>;
  }
  if(firstRequest){
    const step=steps[index];
    const saved=result?.ok && created.includes(code) && last?.code===code && live.some(r=>r.kind==="database"&&r.value!==undefined);
    const summerAvailable=!inspect("summer").length;
    const triedMissing=active && last.type==="redirect" && code==="summer" && result?.ok===false && result.reason==="unknown-link";
    const opened=saved && last?.type==="redirect";
    return <section className={s.first} aria-label="Try your link">
      {replaying ? <>
        <span role="status">{index+1}/{steps.length} · {step.node} · {step.status??captions[step.action]??step.action}</span>
        <button onClick={()=>move(index,!playing)}>{playing?"Pause replay":"Resume replay"}</button>
        <button onClick={()=>move(steps.length-1)}>Show result</button>
      </> : saved ? <>
        <span role="status">{opened?"302 · Redirected to "+result.value:"201 · Saved sf.test/"+code+" in the database"}</span>
        {opened ? <button className={s.main} onClick={firstRequest.next}>Next · Find the limit →</button>
          : <button className={s.main} onClick={()=>submit("redirect")}>Open link · sf.test/{code}</button>}
        {active && <button onClick={()=>move(0,true)}>Replay</button>}
      </> : <>
        <form onSubmit={e=>{e.preventDefault();if(summerAvailable && destination)submit("create","summer",destination);else submit("create")}}>
          <label>Destination URL<input value={destination} onChange={e=>setDestination(e.target.value)}/></label>
          <button className={s.main} disabled={!origin}>Create link</button>
        </form>
        {summerAvailable && !triedMissing && <button disabled={!origin} onClick={()=>submit("redirect","summer")}>Try /summer before saving</button>}
        {triedMissing && <span role="status">404 · The app reached the database, but /summer has no destination yet. Create the link, then try again.</span>}
        {error && <span role="alert">{error}</span>}
        {active && result && !result.ok && !triedMissing && <span role="alert">{steps.at(-1)?.explanation || "Request failed. Check the connections in More tools."}</span>}
      </>}
    </section>;
  }
  return <section className={s.panel}>
    <div className={s.head}><Link2 size={17}/>Try one request
      <small>Simulation only · Sending pauses load traffic. Reset clears links.</small>
      {sources.length>1&&<select aria-label="Request source" value={origin} onChange={e=>choose(e.target.value)}>
        {sources.map(id=><option key={id}>{id}</option>)}
      </select>}
    </div>
    <div className={s.forms}>
      <form onSubmit={e=>{e.preventDefault();submit("create")}}>
        <input aria-label="Destination URL" placeholder="https://example.com" value={destination} onChange={e=>setDestination(e.target.value)}/>
        <input aria-label="Custom code" placeholder="Code (optional)" value={alias} maxLength={48} onChange={e=>setAlias(e.target.value)}/>
        <button className={s.create} disabled={!origin}>Create link</button>
      </form>
      <form onSubmit={e=>{e.preventDefault();submit("redirect")}}>
        <small>sf.test/</small><input aria-label="Short link" list="created-links" placeholder="Code or short URL" value={code} onChange={e=>{setConfirm("");setLast(undefined);highlight(undefined);setCode(e.target.value.replace(/^(?:https?:\/\/)?sf\.test\//i,""))}}/>
        <datalist id="created-links">{created.map(k=><option value={k} key={k}/>)}</datalist>
        <button disabled={!origin||!code}>Open link <ArrowRight size={14}/></button>
      </form>
    </div>
    {!origin&&<small>Build a request path below or choose Starter to try the sample address.</small>}
    {origin && !replaying && <small className={s.result}>
      {profile===2?"One-use tickets creates and opens its own links.":
        targets.length ? `Redirects from ${origin} → ${targets.slice(0,3).map(k=>"sf.test/"+k).join(", ")}${targets.length>3?" and "+(targets.length-3)+" more":""}. Your links take priority.`
        :"Create a link to direct reads to it. Otherwise, Run starts with writes until a link is stored."}
    </small>}
    {error&&<p role="alert">{error}</p>}
    {last && result && !replaying && <div className={s.result} role="status">
      <b>sf.test/{last.code}</b>
      {!result.ok?<div className={s.failure}><strong>{steps.at(-1)?.status}</strong> {steps.at(-1)?.explanation}</div>:
        last.type==="redirect"?<>
          <span>302 → {result.value}</span>
          {valid(result.value??"")&&<a href={result.value} target="_blank" rel="noopener noreferrer">Visit destination ↗</a>}
        </>:<span>{last.type==="create"?"201 · Link created":last.type==="update"?"Database updated":last.type==="delete"?"Link deleted":"Database unchanged"}</span>}
      {active&&role&&<small>{role} · {read?.node}{stale?" · This copy is behind the primary. Advance the copy and retry.":""}</small>}
      {changes && last.type!=="redirect" && <small>{changes}</small>}
      <small>{last.trace.elapsedMs} ms simulated</small>
      {result.ok && last.type==="redirect" && cacheRead && <small>{steps.some(h=>h.action==="miss")?"Cache miss · Read from storage and fill cache":"Cache hit · No database read"}</small>}
    </div>}
    {active && <div className={s.replay}>
      <button aria-label="Replay request" onClick={()=>move(0,true)}><RotateCcw size={14}/></button>
      <button aria-label={playing?"Pause replay":"Play replay"} onClick={()=>move(!playing&&index===steps.length-1?0:index,!playing)}>{playing?<Pause size={14}/>:<Play size={14}/>}</button>
      <button aria-label="Previous step" disabled={index===0} onClick={()=>move(index-1)}>←</button>
      <input type="range" aria-label="Request step" min="0" max={steps.length-1} value={index} onChange={e=>move(+e.target.value)}/>
      <button aria-label="Next step" disabled={index===steps.length-1} onClick={()=>move(index+1)}>→</button>
      <small>{index+1}/{steps.length} · {steps[index].ms} ms</small>
      <b className={steps[index].failure?s.failure:undefined}>{steps[index].node} · {steps[index].status ?? (steps[index].kind==="cache" && ["hit","miss"].includes(steps[index].action)
        ? "CACHE "+steps[index].action.toUpperCase()
        : steps[index].kind==="database" && steps[index].action==="update" ? "DATABASE UPDATE"
        : captions[steps[index].action]??steps[index].action)}</b>
      <button onClick={()=>move(steps.length-1)}>Show result</button>
    </div>}
    {code&&<div className={s.storage}>
      <strong>{replaying?"Replay":"Stored copies"} · {code}</strong>
      {records.length===0&&<small>No entry for this code</small>}
      {records.map(r=><span key={r.id}><b>{r.id}</b> {stats.metrics[r.id]?.group?.role} · {r.value??"Empty"} {r.remainingMs!==null&&" · "+Math.ceil(r.remainingMs/1000)+"s TTL"} {!r.online&&" · offline"}</span>)}
      {!replaying && last?.type==="create" && result?.ok && last.code===code && <small>Open twice to compare the paths. Connect a cache to the app to reuse the first lookup.</small>}
      {!replaying&&pending.length>0&&<><small>Replication lag · recent changes may be missing on the replica. A cache can keep an old answer after the copy catches up.</small>
        <button disabled={running} onClick={()=>{elapse(Math.max(1000,...pending.map(g=>g.remaining+100)));setLast(undefined)}}>Advance copy</button></>}
      {mismatch&&<em>Cache differs from storage.</em>}
    </div>}
    {code&&<details><summary>Manage link · Update destination, cache or delete</summary>
      <div className={s.manage}>
      <label>Update strategy
        <select value={strategy} onChange={e=>setStrategy(e.target.value as Strategy)}>
          {Object.entries(strategies).map(([id,[name]])=><option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <small>{strategies[strategy][1]} Caches are grouped by shared database.</small>
      <div className={s.result}>
        <button disabled={!origin} onClick={()=>submit("update")}>Update destination</button>
        <button disabled={!origin} onClick={()=>submit("invalidate")}>Invalidate caches</button>
        {strategy==="ttl" && <button disabled={!expiry} onClick={()=>{elapse(expiry);setLast(undefined)}}>Advance to next expiry ({expiry} ms)</button>}
        {confirm===code ? <>
          <button className={s.danger} onClick={()=>submit("delete")}>Confirm delete {code}</button>
          <button onClick={()=>setConfirm("")}>Cancel</button>
        </>:<button disabled={!origin} className={s.danger} onClick={()=>setConfirm(code)}>Delete short URL</button>}
      </div>
      <small>Update uses the destination field above. Invalidation keeps the database record. Deletion removes the record and invalidates its caches.</small>
    </div></details>}
    {created.length>0&&<details><summary>My links ({created.length}) · creation history</summary>
      <div className={s.result}>{created.map(k=><button key={k} disabled={!origin} onClick={()=>submit("redirect",k)}>sf.test/{k}</button>)}</div>
    </details>}
  </section>;
}
