"use client";

import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { ArrowLeft, Database, Layers, Server, Users, Pause, Play, RotateCcw, Plus } from "lucide-react";
import { advance, emptyFlow, ticks, perServer } from "@/lib/shortLinks";
import s from "./bench.module.css";

const fmt = (n: number) => n.toLocaleString("en-US");
const blank = { rate: 500, servers: 1, cache: false, wires: [false,false,false], hot: 90, capacity: 1000 };
function Queue({label,count,delta}:{label:string;count:number;delta:number}) {
  return <div className={s.queue}>
    <div>{label}<strong>{fmt(count)}</strong></div>
    <div className={s.cells} data-draining={delta<0}>
      {Array.from({length:32},(_,i)=><i key={i} data-lit={count>i*500}/>)}
    </div>
    <small>{count===0 ? "Clear" : delta===0 ? "Holding steady" :
      (delta>0 ? "Growing by " : "Draining by ")+fmt(Math.abs(delta))+"/s"}</small>
  </div>;
}

export function TrafficBench({guide}:{guide:()=>void}) {
  const [config,setConfig] = useState(blank);
  const {rate,servers,cache,wires,hot,capacity} = config;
  const [flow,setFlow] = useState(emptyFlow);
  const [paused,pause] = useState(false);
  const [selected,select] = useState<number|null>(null);
  const dropped = useRef(false);
  const [drag,move] = useState<[number,number]|null>(null);
  const [notice,tell] = useState("");
  const [speed,setSpeed] = useState(1);
  const patch = (p:Partial<typeof blank>) => setConfig(c=>({...c,...p}));
  useEffect(()=>{
    if(paused) return;
    const id=setInterval(()=>setFlow(f=>advance(f,rate,servers,wires,hot,capacity)),1000/ticks/speed);
    return ()=>clearInterval(id);
  },[paused,rate,servers,wires,hot,capacity,speed]);

  function wire(i:number) {
    patch({wires:wires.map((w,j)=>j===i?!w:w)});
    tell("Server "+(i+1)+(wires[i]?" disconnected. All its reads now go to the database.":" connected. Only misses need a database read."));
    select(null);
  }
  function resize(n:number) {
    patch({servers:n,wires:wires.map((v,i)=>i<n && v)});
    select(null);
    tell(n>servers?"Traffic splits automatically. New servers start without a cache connection.":"New traffic is redistributed. Pending reads stay in the database queue.");
  }
  const ys=servers===1?[150]:servers===2?[85,215]:[52,150,248];
  const connected=wires.filter(Boolean).length;
  const dFront=rate-(flow.hits+flow.reads)*ticks;
  const dDb=(flow.reads-flow.served)*ticks;
  const hint=selected!==null ? "Select the cache to finish the connection." :
    paused ? "Simulation paused. Edit connections, then press Run to see the effect." :
    flow.front && dFront>=0 ? "The app can’t keep up. Add a server and watch both queues." :
    flow.db && dDb>=0 ? !cache ? "Reads are piling up. Add a cache to reuse popular results." :
    connected<servers ? "Connect each server to the cache using its round port." :
    "Misses exceed database capacity. Try more database capacity or fewer clicks." :
    flow.front+flow.db ? "Older requests are still being served. Use 5× to watch them drain faster." :
    rate<2500 ? "The concert link works. Send a viral rush and keep both queues clear." :
    "Both queues are clear. Now try reducing the percentage of repeated clicks.";
  function path(id:string,x:number,y:number,endX:number,endY:number,load:number,mint=false) {
    const mid=(x+endX)/2;
    const d=`M${x} ${y} C${mid} ${y},${mid} ${endY},${endX} ${endY}`;
    const color=mint?"#57e2bb":"#94afff";
    return <g key={id}>
      <path d={d} stroke={load?color:"#3b4863"} opacity=".62" strokeWidth={load?2:1.5} fill="none"/>
      {load>0 && <path className={s.packets} pathLength="100" d={d} stroke={color} strokeLinecap="round"
        strokeWidth="5" strokeDasharray={load>250?"1 12":"1 30"} fill="none"/>}
    </g>;
  }
  return <div className={s.wrap}>
    <header><Link href="/roadmap"><ArrowLeft size={15}/> Roadmap</Link><Link href="/playground/url-shortener">Blank canvas ↗</Link><button onClick={guide}>Guided story →</button></header>
    <h1>URL shortener <span>Live workspace</span></h1>
    <p>Keep <b>sf.test/gig7</b> running at 2,500 clicks per second. Add capacity and wire up a cache without stopping traffic.</p>
    <div className={s.tools}>
      <button className={s.rush} onClick={()=>{patch({rate:2500});pause(false);tell("")}}>Viral rush · 2,500/s</button>
      <button disabled={servers===3} onClick={()=>resize(servers+1)}><Plus/> Add server</button>
      <button disabled={cache} onClick={()=>{patch({cache:true});tell("Cache placed. Drag from a server’s round port to the cache, or tap the port then the cache.")}}><Plus/> Add cache</button>
      <button onClick={()=>pause(!paused)}>{paused?<Play/>:<Pause/>}{paused?"Run":"Pause"}</button>
      <button onClick={()=>setSpeed(speed===1?5:1)}>{speed}× speed</button>
      <button onClick={()=>{setConfig(blank);setFlow(emptyFlow);pause(false);select(null);tell("");setSpeed(1)}}><RotateCcw/> Reset</button>
    </div>
    <div className={s.panel}>
      <div className={s.map} data-paused={paused}
        onPointerMove={e=>{
          if(drag){const r=e.currentTarget.getBoundingClientRect();move([(e.clientX-r.left)*900/r.width,(e.clientY-r.top)*300/r.height])}
        }}
        onPointerCancel={()=>move(null)}
        onPointerUp={e=>{
          if(drag && selected!==null && document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-cache]")) { dropped.current=true; wire(selected); }
          move(null);
        }}>
        <svg viewBox="0 0 900 300" preserveAspectRatio="none" aria-hidden>
          {ys.map((y,i)=>path("in"+i,148,150,310,y,flow.loads[i]))}
          {ys.map((y,i)=>path("db"+i,470,y+10,735,215,flow.loads[i]-flow.saved[i]))}
          {ys.map((y,i)=>wires[i]&&path("hit"+i,470,y-16,735,67,flow.saved[i],true))}
          {drag && selected!==null && <path stroke="#69ffcf" strokeWidth="2" strokeDasharray="6 4" d={`M470 ${ys[selected]-16} L${drag[0]} ${drag[1]}`}/>}
        </svg>
        <div className={s.node} style={{left:"9%",top:"50%"}}><Users/>Fans<small>{fmt(rate)}/s</small></div>
        {ys.map((y,i)=><div key={i} className={s.node} style={{left:"43.3%",top:y/3+"%"}} data-busy={flow.front>0}>
          <Server/>Server {i+1}<small>{fmt(flow.loads[i]*ticks)} / {fmt(perServer)}</small>
          <button className={s.port} aria-label={(wires[i]?"Disconnect":"Connect")+" server "+(i+1)} data-on={wires[i]||selected===i}
            onPointerDown={e=>{
              dropped.current=false;
              if(cache&&!wires[i]){e.currentTarget.setPointerCapture(e.pointerId);select(i);move([470,y-16])}
            }}
            onClick={e=>{
              if(!cache){tell("Add a cache first, then use this port.");return}
              if(dropped.current && e.detail!==0) return;
              if(wires[i]) wire(i);
              else select(i);
            }}>●</button>
        </div>)}
        <button data-cache className={s.node} data-ready={selected!==null} style={{left:"89%",top:"22.33%"}}
          onClick={()=>{if(!cache){patch({cache:true});tell("Tap a server port, then tap this cache.")}
            else if(selected!==null)wire(selected);else tell("Start at a round server port. Tap a green port to disconnect it.")}}>
          <Layers/>{cache?"Cache":"+ Cache"}<small>{cache?connected?fmt(flow.hits*ticks)+" hits/s":"Unwired":"Optional"}</small>
        </button>
        <div className={s.node} style={{left:"89%",top:"71.67%"}} data-busy={flow.db>0}><Database/>Database<small>{fmt(flow.reads*ticks)} / {fmt(capacity)}</small></div>
      </div>
      <div className={s.queues}>
        <Queue label="Waiting for app" count={flow.front} delta={dFront}/>
        <Queue label="Waiting for database" count={flow.db} delta={dDb}/>
      </div>
      <div className={s.status}>{hint}<small>{fmt(flow.completed)} of {fmt(flow.arrivals)} clicks served</small></div>
    </div>
    <div className={s.controls}>
      <label>Clicks/s · {fmt(rate)}<input type="range" min="0" max="4500" step="100" value={rate} onChange={e=>patch({rate:+e.target.value})}/></label>
      <label>Repeat clicks · {hot}%<input type="range" min="0" max="100" step="5" value={hot} onChange={e=>patch({hot:+e.target.value})}/></label>
      <label>Database reads/s · {fmt(capacity)}<input type="range" min="500" max="5000" step="500" value={capacity} onChange={e=>patch({capacity:+e.target.value})}/></label>
    </div>
    <div className={s.tools}>
      <button disabled={servers===1} onClick={()=>resize(servers-1)}>Remove last server</button>
      <button disabled={!cache} onClick={()=>{patch({cache:false,wires:[false,false,false]});select(null);tell("Cache removed. All requests need database reads.")}}>Remove cache</button>
      <small role="status">{notice}</small>
    </div>
    <details><summary>Reading the diagram</summary>
      Each server handles 1,500 clicks/s. Numbers show incoming work / capacity per second, sampled every quarter second.
      Blue paths carry clicks and database reads. Green paths show repeat clicks answered by a warm cache.
      Tap a server port then the cache to connect, or tap a connected port to disconnect.
      Each queue block represents up to 500 waiting clicks. Counters continue above 16,000.
      Requests never expire in this model. Cache lookups are instant and existing reads stay queued.
      The guided story uses a different server size. Opening it resets this live session.
    </details>
  </div>;
}


