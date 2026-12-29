"use client";

import Link from "next/link";
import {useEffect,useState} from "react";
import {Network,Server} from "lucide-react";
import {balancing,baseline,type Backend,type Setup,type Method} from "@/simulation/balancing";
import {capacity} from "@/simulation/scaling";
import s from "../scaling/scaling.module.css";
import b from "./balance.module.css";
import {RoutingDemo} from "./RoutingDemo";

const methods={
  round:["Round robin","Take turns across healthy servers. Each gets an equal share, regardless of size."],
  weighted:["Weighted round robin","Give each server a share proportional to its weight. A weight of 2 gets twice the requests of a weight of 1."],
  least:["Least connections","Send each request to the server with the fewest open connections. Watch what happens when one gets slow."]
};
const fmt=(v:number)=>v.toLocaleString("en-US");
function create(config=baseline()){
  const engine=balancing(config);
  return {engine,config,frame:engine.view()};
}
export default function LoadBalancing(){
  const [{engine,config,frame:f},set]=useState(()=>create());
  const [running,run]=useState(true);
  const [demo,peek]=useState(false);
  const {method,servers,rate}=config;
  useEffect(()=>{
    if(!running) return;
    const timer=setInterval(()=>{
      const frame=engine.tick();
      set(old=>old.engine===engine?{...old,frame}:old);
    },250);
    return ()=>clearInterval(timer);
  },[engine,running]);
  function edit(patch:Partial<Setup>){
    const next={...config,...patch};
    set({engine,config:next,frame:engine.edit(next)});
  }
  function update(n:Backend,patch:Partial<Backend>){
    edit({servers:servers.map(item=>item===n?{...item,...patch}:item)});
  }
  const healthy=servers.filter(n=>n.online);
  const total=healthy.reduce((sum,n)=>sum+capacity(n),0);
  const assigned=servers.reduce((sum,n)=>sum+f.received[n.id],0);
  const hot=healthy.find(n=>f.received[n.id]>capacity(n)+2 && f.metrics[n.id].backlog>5);
  const slow=healthy.find(n=>n.delayMs===80);
  const hint=!healthy.length?"All servers are offline. Restore one to give requests a route.":
    f.settling?"The last second still includes the previous settings. Watch the new traffic split settle.":
    rate>total?"Only "+fmt(total)+"/s of healthy capacity remains. No routing strategy can handle "+fmt(rate)+"/s. Restore a server, add cores or lower traffic.":
    hot?hot.id+" gets "+fmt(f.received[hot.id])+"/s but handles "+fmt(capacity(hot))+"/s. "+(method==="round"?"Equal turns overload it. Try weighting by server size.":method==="weighted"?"Reduce its weight or increase another server’s share.":"Watch how open connections change where the next requests go."):
    slow&&method==="least"?"Slow responses on "+slow.id+" keep connections open. The balancer tries to equalize open connections, so faster servers can build queues even when the slow one has room.":
    f.waiting>10?"New traffic can move elsewhere, but queued work stays where it arrived. Watch whether the waiting count falls.":
    healthy.length<servers.length?"The balancer skips offline servers. Watch the remaining servers share the traffic.":
    slow?"Slow responses hold connections open. Try least connections and watch "+slow.id+"’s share.":
    method==="weighted"?"Compare the share of requests with each server’s capacity. Try changing a weight.":method==="least"?"Try slowing one server. Does the balancer need you to change its weight?":"Try reducing the size of one server. Will equal turns still work?";
  return <div className={s.page}>
    <Link href="/roadmap#concept-5">← Roadmap</Link> <small> / Concept experiment</small>
    <h1>Load balancing</h1>
    <p>Why is one server falling behind when the others have room? <strong>Change how requests are shared.</strong></p>
    <section className={s.board}>
      <div className={s.controls}>
        <label>Traffic <strong>{fmt(rate)}/s</strong><input type="range" aria-label="Requests per second" min="300" max="4000" step="100" value={rate} onChange={e=>edit({rate:+e.target.value})}/></label>
        <button className={s.accent} onClick={()=>run(!running)}>{running?"Pause":"Resume"}</button>
        <button onClick={()=>set(create(config))}>Restart traffic</button>
        <button onClick={()=>{set(create());run(true);peek(false)}}>Reset</button>
      </div>
      <div className={s.stats}>
        <div>Completed/s<strong>{fmt(f.completed)}</strong></div>
        <div>Waiting now<strong className={f.waiting>10?s.warn:""}>{fmt(f.waiting)}</strong></div>
        <div>Failed/s<strong className={f.failed?s.warn:""}>{fmt(f.failed)}</strong></div>
        <small>{running?"Live":"Paused"} · last second</small>
      </div>
      <div className={b.stage}>
        <div className={b.router}>
          <h2><Network size={18}/> Load balancer</h2>
          <div className={b.buttons}>{(Object.keys(methods) as Method[]).map(id=>
            <button key={id} aria-pressed={method===id} onClick={()=>edit({method:id})}>{methods[id][0]}</button>)}</div>
          <p>{methods[method][1]}</p>
          <button className={b.peek} aria-expanded={demo} onClick={()=>peek(!demo)}>{demo?"Close example":"See one request at a time"}</button>
          {demo&&<RoutingDemo key={JSON.stringify([method,servers])} config={config}/>}
        </div>
        <svg className={b.routes} viewBox="0 0 100 50" preserveAspectRatio="none" aria-hidden="true">
          {servers.map((n,i)=><path key={n.id} d={`M50 0 C50 30 ${(i+.5)*100/3} 20 ${(i+.5)*100/3} 50`} vectorEffect="non-scaling-stroke"
            className={n.online&&f.received[n.id]?s.flow:s.dead}
            style={{strokeWidth:2+5*f.received[n.id]/Math.max(1,assigned),animationPlayState:running?"running":"paused",animationDuration:1500/Math.max(200,f.received[n.id])+"s"}}/>)}
        </svg>
        <div className={b.cards}>{servers.map(n=>{
          const m=f.metrics[n.id],count=f.received[n.id],cap=capacity(n);
          const busy=m.backlog>10;
          return <div key={n.id} className={b.card} data-state={!n.online?"off":busy?"hot":"ok"}>
            <h3><Server size={15}/> {n.id} · {!n.online?"Offline":busy?"Queueing":n.delayMs===80?"Slow":"Online"}</h3>
            <strong>{fmt(count)}/s</strong>
            <span>{assigned?Math.round(100*count/assigned):0}% of traffic</span>
            <div className={b.bar}><i style={{width:Math.min(100,100*count/cap)+"%"}}/></div>
            <span>Capacity {fmt(cap)}/s</span>
            <b className={busy?s.warn:""}>{fmt(m.backlog)} waiting</b>
            <span>{fmt(m.queued+m.inFlight)} open</span>
            <label>Cores <select aria-label={n.id+" cores"} value={n.cores} onChange={e=>update(n,{cores:+e.target.value})}>{[2,4,8].map(c=><option key={c}>{c}</option>)}</select></label>
            {method==="weighted"&&<label>Weight <select aria-label={n.id+" weight"} value={n.weight} onChange={e=>update(n,{weight:+e.target.value})}>{[1,2,3,4,5,6,7,8].map(c=><option key={c}>{c}</option>)}</select></label>}
            <button disabled={!n.online} aria-pressed={n.delayMs===80} aria-label={(n.delayMs===80?"Speed up ":"Slow down ")+n.id} onClick={()=>update(n,{delayMs:n.delayMs===80?4:80})}>{n.delayMs===80?"Speed up":"Slow down"}</button>
            <button aria-label={(n.online?"Fail ":"Restore ")+n.id} onClick={()=>update(n,{online:!n.online})}>{n.online?"Fail":"Restore"}</button>
          </div>;
        })}</div>
      </div>
      <div className={s.hint}>{!running&&"Paused. Resume to see new traffic. "}{hint}</div>
    </section>
    <details className={s.panel}><summary>How to read the experiment</summary>
      <p>Each line shows a route. The number above each bar counts incoming requests per second. A full bar means incoming traffic reaches or exceeds capacity. The waiting count shows work that has built up.</p>
      <p>Each core handles 250 requests/s. Each request uses one connection until it finishes, including time spent waiting. Slow down increases response time from 4 to 80 ms while keeping processing capacity fixed, like waiting on an external service.</p>
      <p>Health checks are instant. Failure drops work on that server. Queues hold 3,000 requests each and requests time out after 4 seconds waiting. Restart traffic starts a fresh run with your settings. Reset restores the starting setup.</p>
    </details>
    <p><Link href="/experiments/scaling">← Vertical vs horizontal scaling</Link> · <Link href="/experiments/caching">Next · Caching →</Link></p>
  </div>;
}
