"use client";

import Link from "next/link";
import {useCallback,useEffect,useMemo,useState} from "react";
import {ArrowRight,Database,Monitor,RotateCcw,Server,Zap} from "lucide-react";
import {beach,winter,cacheFrames,createRun,trafficPair,type Trace} from "@/simulation/caching";
import {RequestReplay,useRequestReplay} from "@/components/simulator/RequestReplay";
import s from "./page.module.css";

const fmt=(n:number)=>n.toLocaleString("en-US");
const short=(url?:string)=>url?.replace("https://example.com","")??"—";
const has=(t:Trace,node:string,action:string)=>t.steps.some(h=>h.node===node&&h.action===action);

const edges=[["visitors","api"],["api","cache"],["api","db"]] as const;
function Mapping({url}:{url:string}){
  return <div className={s.mapping}><small>Key</small> /summer<br/><small>Destination</small> {url.replace("https://","")}</div>;
}

function Traffic(){
  const [pair,setPair]=useState(()=>({next:trafficPair()}));
  const [frame,show]=useState<ReturnType<typeof pair.next>|null>(null);
  const [playing,play]=useState(false);
  const done=frame?.second===10;
  useEffect(()=>{
    if(!playing||done)return;
    const id=setInterval(()=>{
      const next=pair.next();
      show(next);
      if(next.second===10)play(false);
    },1000);
    return ()=>clearInterval(id);
  },[playing,pair,done]);
  function reset(){
    play(false);
    setPair({next:trafficPair()});
    show(null);
  }
  return <details onToggle={e=>{if(!e.currentTarget.open)play(false)}}>
    <summary>What if 2,000 visitors open the link every second?</summary>
    <p>Two separate runs, ten seconds, one popular link. Both databases can start 1,500 reads/s. One app already has a copy that lasts 30 seconds. Your single clicks stay separate.</p>
    <div className={s.row}>
      <button disabled={done} onClick={()=>play(!playing)}>{done?"Run complete":playing?"Pause traffic":frame?"Resume traffic":"Run traffic"}</button>
      <button disabled={done} onClick={()=>{play(false);show(pair.next())}}>+1 second</button>
      <button onClick={reset}>Reset traffic</button>
      <small>Second {frame?.second??0} of 10</small>
    </div>
    <div className={s.comparison} data-playing={playing}>
      {(["direct","warm"] as const).map(id=>{
        const stats=frame?.[id];
        const warm=id==="warm";
        return <article key={id}>
          <h2>{warm?"Warm cache":"No cache"}</h2>
          <div className={s.stream}><Server size={16}/> App <i/>{warm?<><Zap size={16}/> Cache</>:<><Database size={16}/> Database</>}</div>
          <b>{stats?fmt(stats.replies)+"/s":"—"} replies</b>
          <div>Database · {stats?fmt(stats.lookups):"—"} reads/s</div>
          <progress max={3000} value={stats?.waiting??0} aria-label="Database queue"/>
          <small>{stats?fmt(stats.waiting):"—"} waiting · {stats?fmt(stats.errors):"—"} rejected/s</small>
        </article>;
      })}
    </div>
    {frame&&<>
      <details><summary>Detailed metrics</summary>
      <table><thead><tr><th>Last second</th><th>Bypass</th><th>Warm cache</th></tr></thead>
      <tbody>{([
        ["Database reads","lookups"],["Replies","replies"],["Waiting at database","waiting"],
        ["Rejected","errors"],["Avg. wait (ms)","latency"],["Hit rate (%)","hitRate"]
      ] as const).map(([label,key])=><tr key={key}><td>{label}</td>
        {[frame.direct,frame.warm].map((v,i)=><td key={i}>{v[key]==null?"—":fmt(v[key])}</td>)}</tr>)}</tbody></table></details>
      <p>With a saved copy, {fmt(frame.warm.hits)} requests found the link in cache this second. The database started {fmt(frame.direct.lookups-frame.warm.lookups)} fewer reads. Different links or expired copies would mean more misses.</p>
    </>}
  </details>;
}

export default function Caching(){
  const [session,reset]=useState(0);
  return <Experiment key={session} reset={()=>reset(session+1)}/>;
}

function Experiment({reset}:{reset:()=>void}){
  const [run]=useState(()=>createRun());
  const [view,show]=useState(()=>run.view());
  const [clock,playClock]=useState(false);
  const [trace,record]=useState<Trace|null>(null);
  const [previous,remember]=useState<number|null>(null);
  const [message,say]=useState("Open the short link. Which component knows where /summer goes?");
  const frames=useMemo(()=>trace?cacheFrames(trace):[],[trace]);
  const player=useRequestReplay(frames);
  const {current,busy}=player;
  const {config,online}=view;
  const {cache,ttlMs}=config;
  const copy=current?current.copy:view.copy;
  const destination=current?current.db:view.destination;
  const stale=current?current.stale:view.stale;
  const remaining=copy?.remainingMs??0;
  const [lifetime,setLifetime]=useState(ttlMs);
  const operation=trace?.steps[0].action;
  const opened=operation==="redirect";
  const failed=!!current?.error;
  const visited=frames.slice(0,player.index+1);
  const read=visited.some(h=>h.node==="db"&&h.action==="hit");
  const checked=visited.find(h=>h.node==="cache");
  const result=trace?.result;
  const answer=result?.ok?result.value:undefined;
  const finished=!!trace&&!busy;
  const status=failed?"Cache offline. This app stops when the cache fails. Uncheck Use cache to try the database directly, or restore the cache.":
    operation==="update"?(stale?"Only the database changed. Which destination will the next visitor get?":"The new destination is saved. Open /summer to check it."):
    operation==="invalidate"?"Copy cleared. Open /summer to fetch the current destination.":
    checked?.action==="miss"?"Cache miss. The app had to read the database and save a copy. Open /summer again. Can it skip that trip?":
    checked?.action==="hit"?(stale?"Stale hit. The fast reply sent the visitor to the old page. Clear the copy or let it expire, then open the link again.":"Cache hit. The copy answered and the database was skipped. What if the destination changes?"):
    "The database answered. Each visit repeats the lookup. Turn on Use cache and open /summer twice.";

  function changed(text:string){
    playClock(false);
    show(run.view());
    record(null);
    say(text);
  }
  function send(t:Trace){
    playClock(false);
    if(opened&&result?.ok&&trace)remember(trace.elapsedMs);
    if(has(t,"cache","stored"))setLifetime(ttlMs);
    record(t);
    show(run.view());
    player.start();
  }
  const advance=useCallback((ms:number)=>{
    run.advance(ms);
    const next=run.view();
    show(next);
    record(null);
    if(!next.copy)playClock(false);
    say(next.copy?"The copy is still available. A hit does not restart its lifetime.":"Expired. The database still holds the link. Open /summer to see where the app looks next.");
  },[run]);
  useEffect(()=>{
    if(!clock)return;
    const timer=setInterval(()=>advance(Math.min(100,run.view().copy?.remainingMs??0)),100);
    return ()=>clearInterval(timer);
  },[advance,clock,run]);
  const actor=opened||!trace?"Visitor":"Link owner";
  const description=busy?current.label:finished?status:message;
  return <div className={s.page}>
    <Link href="/roadmap#concept-6">← Roadmap</Link> <small> / Traffic management · 06</small>
    <h1>Caching</h1>
    <p>The short link <b>sf.test/summer</b> starts out pointing to <b>example.com/beach</b>. Can a temporary copy save a trip to the database?</p>
    <section className={s.board}>
      <div className={s.row}>
        <button className={s.primary} disabled={busy} onClick={()=>send(run.open())}>Open /summer <ArrowRight size={16}/></button>
        <label><input type="checkbox" checked={cache} disabled={busy} onChange={()=>{
          run.edit({...config,cache:!cache});
          changed(cache?"Bypassed. The app will go straight to the database.":!online?"Cache offline. Try a request or restore it.":copy?.value?"The cache still has a copy. Which value will come back?":"The cache is empty. Where will the first answer come from?");
        }}/> Use cache</label>
        <button className={s.reset} onClick={reset}><RotateCcw size={14}/> Reset</button>
      </div>
      <RequestReplay motion={player} edges={edges} className={failed?s.scene+" "+s.failure:s.scene}>
        <article data-node="visitors" data-active={current?.node==="visitors"} data-warn={failed&&current?.node==="visitors"} className={s.node}>
          <Monitor/><b>{actor}</b><small>{finished&&failed?"503 · Error":finished&&opened?"302 · Redirect":"sf.test/summer"}</small>
        </article>
        <article data-node="api" data-active={current?.node==="api"} data-warn={failed&&current?.node==="api"} className={s.node}>
          <Server/><b>App server</b><small>{!online&&cache?"Cache required":cache?"Cache first":"Direct lookup"}</small>
        </article>
        <article data-node="cache" data-active={current?.node==="cache"} data-warn={stale||!online} className={s.node}>
          <strong><Zap size={16}/> Cache</strong>
          {copy?.value?<Mapping url={copy.value}/>:<span>No copy</span>}
          <small>{!online?"Offline":!cache?"Bypassed":stale?"Outdated copy":checked?.action==="hit"?"Hit · copy used":checked?.action==="miss"&&!copy?.value?"Miss · empty":copy?.value?"Temporary copy":"Empty"}</small>
          {remaining>0&&<div className={s.life}><progress value={remaining} max={lifetime} aria-label="Copy lifetime remaining"/> {(remaining/1000).toFixed(2)} s left</div>}
        </article>
        <article data-node="db" data-active={current?.node==="db"} data-dim={finished&&!read&&operation!=="update"} className={s.node}>
          <strong><Database size={16}/> Database</strong>
          {destination&&<Mapping url={destination}/>}
          <small>{read?"Read this time":finished&&operation!=="update"?"Skipped":"Saved destination"}</small>
        </article>
      </RequestReplay>
      {trace&&<div className={s.row}>{player.controls}</div>}
      <div className={s.note} role="status" data-error={failed}>{description}</div>
      {(!trace||opened)&&<div className={s.metrics}>
        <div>Visitor gets<b>{!finished?"—":failed?"503 error":short(answer)}</b></div>
        <div>Database reads<b>{trace?Number(read):"—"}</b></div>
        <div>Wait time<b>{finished?trace.elapsedMs+" ms":"—"}</b>{previous!==null&&<small> Previous · {previous} ms</small>}</div>
      </div>}
      {remaining>0&&<div className={s.row}>
        <b>Copy lifetime</b>
        <button disabled={busy} onClick={()=>{record(null);playClock(!clock);}}>{clock?"Pause clock":"Start clock"}</button>
        <button disabled={busy||clock} onClick={()=>advance(Math.min(remaining,1000))}>+1 second</button>
        <button disabled={busy} onClick={()=>advance(remaining)}>Advance to expiry</button>
        <small>{clock?"Running":"Clock paused"}</small>
      </div>}
    </section>
    <details>
      <summary>What if the destination changes?</summary>
      <p>Save a new destination in the database only. Compare the two records, then open /summer. A stale copy holds an older answer.</p>
      <div className={s.row}>
        <button disabled={busy} onClick={()=>send(run.updateDatabase(destination===beach?winter:beach))}>{destination===beach?"Change to /winter":"Restore /beach"}</button>
        <button disabled={busy||!cache||!remaining||!online} onClick={()=>send(run.clearCache())}>Clear cache copy</button>
      </div>
      <p>Time to live (TTL) is how long a copy lasts. A shorter lifetime reduces the time an old answer can be served, but means more database reads. This choice applies to the next copy.</p>
      <div className={s.row}>Next copy
        {[5000,30000].map(ms=><button key={ms} disabled={busy} aria-pressed={ttlMs===ms} onClick={()=>{
          run.edit({...config,ttlMs:ms});show(run.view());
        }}>{ms/1000} s</button>)}
      </div>
    </details>
    <details><summary>What happens if the cache fails?</summary>
      <p>In this simulation a crash erases the temporary copy. With Use cache on, the app depends on it. Stop the cache, open the link, then try bypassing it.</p>
      <button disabled={busy} onClick={()=>{run.setOnline(!online);changed(online?"Cache offline. Open the link to test the current route.":"Cache restored empty. Enable it and open the link to rebuild the copy.");}}>{online?"Stop cache":"Restore cache"}</button>
    </details>
    <Traffic/>
    <nav><Link href="/experiments/load-balancing">← Load balancing</Link>
      <Link href="/experiments/backpressure">Next · Rate limiting &amp; backpressure →</Link></nav>
  </div>;
}
