"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Network, Server as ServerIcon, Users } from "lucide-react";
import { capacity, cost, live, measure, preset, routed, type Design, type Server, type Test } from "@/simulation/scaling";
import { Designs } from "./Designs";
import s from "./scaling.module.css";

const tests = {
  steady:"Steady traffic", spike:"Viral spike", outage:"Server failure", budget:"Limited budget"
};
const fmt=(n:number)=>n.toLocaleString("en-US");
function initial(){
  const design=preset();
  const engine=live(design,400);
  for(let i=0;i<4;i++) engine.tick();
  return {engine,design,rate:400,frame:engine.tick(),spike:0,selected:"S1",serial:1};
}

function label(d:Design){
  const sizes=d.servers.map(n=>n.cores);
  const active=d.servers.filter(n=>routed(d,n)&&n.online&&(!d.lb||d.lb.online)).length;
  return (new Set(sizes).size===1?sizes.length+" × "+sizes[0]:sizes.join(" + "))+" cores"+
    (d.lb?" + balancer":"")+(active<sizes.length?" · "+active+" serving":"");
}

function Challenges({design}:{design:Design}){
  const [test,setTest]=useState<Test>("steady");

  const [report,setReport]=useState<{design:Design; rows:[string,ReturnType<typeof measure>][];choice?:string}>();
  function compare(mode:Test,choice?:string){
    setTest(mode);
    const choices:[string,Design][]=[["Your setup",design]];
    for(const d of [preset(1,8),preset(4),preset(5)]) choices.push(["Example",d]);
    const seen=new Set<string>();
    const rows:[string,ReturnType<typeof measure>][]=[];
    for(const [name,d] of choices){
      const key=JSON.stringify([d.lb?.capacity,d.lb?.online,d.servers.map(n=>[n.cores,n.online,routed(d,n)])]);
      if(seen.has(key)) continue;
      seen.add(key);
      rows.push([name+" · "+label(d)+(d.lb&&d.lb.capacity!==8000?" ("+fmt(d.lb.capacity)+"/s)":""),measure(d,mode)]);
    }
    setReport({design,rows,choice});
  }
  const current=report?.design===design?report:undefined;
  const result=current?.rows[0][1];
  return <details className={s.panel}>
    <summary>Optional · Engineering challenges</summary>
    <p>Test your setup against a specific target from an empty queue. Your live experiment continues separately.</p>
    <div className={s.row}>{(Object.keys(tests) as Test[]).map(t=>
      <button key={t} aria-pressed={t===test} onClick={()=>{setTest(t);setReport(undefined)}}>{tests[t]}</button>)}</div>
    <p>{test==="spike"?
      "Handle 4,000/s for 2 seconds, then 2,000/s for 10 seconds. Clear the backlog without losing requests.":
      <>{test==="outage" && "Take the largest active server offline. "}Handle 2,000/s for 10 seconds with at least 99.9% success and 95% of responses within 100 ms. {test==="budget" && "Spend at most $180/month."}</>}</p>
    <button className={s.accent} onClick={()=>compare(test)}>Test this challenge</button>
    <div className={s.decision}>
      <h2>Which design would you pay for?</h2>
      <p>One server will fail. Choose a design to test it against your own at 2,000/s.</p>
      <div className={s.row}>{["1 × 8 cores · $160","4 × 2 cores · $180","5 × 2 cores · $220"].map((choice,i)=>
        <button key={choice} aria-pressed={current?.choice===choice} onClick={()=>compare("outage",choice)}>{choice}{i>0?" with balancing":""}</button>)}</div>
      {current?.choice && <p role="status"><strong>{current.choice}</strong> {current.choice.startsWith("1")?"Losing your only server stops all traffic.":current.choice.startsWith("4")?"Three surviving servers handle 1,500/s. The queue grows by about 500 every second.":"Four surviving servers still handle 2,000/s."} The extra $60 over one large server buys a balancer and a spare server. The balancer can still fail. Try that on the diagram.</p>}
    </div>
    {report && !current && <p>Design changed. Run again for fresh results.</p>}
    {current && result && <div aria-live="polite">
      <p><strong>{result.pass?"Your design passed the fresh test.":"Your live design would miss the target."}</strong> {test==="outage"?
        "With the largest active server down, your setup completed "+fmt(result.throughput)+"/s.":
        result.missed?fmt(result.missed)+" requests failed or were still unfinished.":test==="budget"&&result.cost>180?"Over budget by $"+(result.cost-180)+"/mo.":"Compare response time and monthly cost below."}</p>
      <div className={s.scroll}><table><thead><tr>{["Design","Done/s","p95","Missed","Waiting","Monthly","Result"].map(h=><th key={h}>{h}</th>)}</tr></thead>
      <tbody>{current.rows.map(([name,r],i)=><tr key={i}><td>{name}</td><td>{fmt(r.throughput)}</td><td>{r.p95===null?"—":fmt(r.p95)+" ms"}</td><td>{fmt(r.missed)}</td><td>{r.waiting}</td><td>${r.cost}</td><td className={r.pass?s.ok:s.warn}>{r.pass?"Pass":"Retry"}</td></tr>)}</tbody></table></div>
      <small>p95 is the time 95% of successful requests finished within. Missed includes failures and requests unfinished after 10 ms for final responses.</small>
    </div>}
  </details>;
}

export default function Scaling(){
  const [state,set]=useState(initial);

  const [details,toggle]=useState(false);
  const [running,run]=useState(true);
  const {engine,design:d,rate,frame:f,spike,selected,serial}=state;
  const {lb,servers}=d;
  const target=servers.find(n=>n.id===selected);
  const demand=spike?4000:rate;
  useEffect(()=>{
    if(!running) return;
    let left=spike;
    const timer=setInterval(()=>{
      const frame=engine.tick();
      if(left && !--left) engine.edit(d,rate);
      const remaining=left;
      set(old=>old.engine===engine?{...old,frame,spike:remaining}:old);
    },250);
    return ()=>clearInterval(timer);
  },[engine,running,d,rate,spike]);

  function edit(design:Design,selection=selected,nextRate=rate,burst=spike,nextSerial=serial){

    engine.edit(design,burst?4000:nextRate);
    set({engine,design,selected:selection,rate:nextRate,spike:burst,serial:nextSerial,frame:engine.view()});
  }
  function change(patch:Partial<Server>){
    edit({...d,servers:servers.map(n=>n===target?{...n,...patch}:n)});
  }
  function addServer(){
    const id="S"+(serial+1);
    edit({...d,servers:[...servers,{id,online:true,connected:false,cores:2}]},id,rate,spike,serial+1);
  }
  function addBalancer(){
    edit({lb:{capacity:8000,online:true},servers:servers.map((n,i)=>({...n,connected:i===0}))},"lb");
  }
  const ready=servers.filter(n=>n.online&&routed(d,n));
  const share=Math.min(demand,lb?.capacity??Infinity)/ready.length;
  const overloaded=ready.find(n=>capacity(n)<share);
  const idle=servers.find(n=>!routed(d,n));
  const loaded=f.waiting>10 || f.p95>100 || f.failed>0;
  const goal=!idle && demand>=2000 && !spike && !loaded && f.completed>=demand && !overloaded && (!lb||lb.online&&lb.capacity>=demand) && ready.length>0;
  const lost=servers.filter(n=>!n.online&&routed(d,n)).length;
  const hint=lb&&!lb.online?"The balancer is down. All requests pass through it. Restore it to resume traffic.":
    !ready.length?"No working route. Restore a server or connect one to the balancer.":
    idle&&!lb?"Traffic still goes straight to "+servers[0].id+". A load balancer can share new requests across servers.":
    idle?"The balancer skips "+idle.id+" until you connect it. Idle servers still cost money.":
    lb && lb.capacity<demand?"The balancer is limiting traffic. Select it and raise its capacity.":
    overloaded?(lost?"After the failure, ":"")+overloaded.id+" receives about "+fmt(Math.round(share))+"/s but handles "+fmt(capacity(overloaded))+"/s. Increase its cores or share the work.":
    f.waiting>10?ready.some(n=>capacity(n)===share)?"New requests use all available capacity. Even with 100% success, old requests still wait. Add spare capacity or lower traffic.":"Watch the queue drain. Older requests can still take seconds to finish.":
    loaded?"Recent requests were slow or failed. Watch the last second of results settle.":
    goal&&lost?"The balancer skipped the failed server. The remaining "+ready.length+" can still serve "+fmt(demand)+"/s.":
    goal&&ready.length===1?"One powerful server handles the load. What happens if it fails?":
    goal?"Each healthy server gets about "+fmt(Math.round(share))+"/s. Try failing one. Will the rest keep up?":
    demand<2000?"Try 2,000/s. Which number changes first when the server can’t keep up?":
    "Watch completed requests catch up with incoming traffic.";
  const total=f.completed+f.failed;
  const more=details||loaded;
  const compact=servers.length>2;
  function connectAll(){
    edit({...d,servers:servers.map(n=>({...n,connected:true}))});
  }
  function meter(id:string,max:number){
    const waiting=f.metrics[id].backlog;
    return <><span>{f.metrics[id].online?f.utilization[id]??0:0}% busy · {fmt(waiting)} waiting</span>
      <span className={s.track}><i style={{width:Math.min(100,100*waiting/max)+"%"}}/></span></>;
  }
  function wire(id:string,x:number,y:number,end:number,active:boolean){
    return <path key={id} d={`M ${x} 50 C ${(x+end)/2} 50 ${(x+end)/2} ${y} ${end} ${y}`}
      vectorEffect="non-scaling-stroke" className={active?s.flow:s.dead} style={{animationPlayState:running?"running":"paused",animationDuration:(1.5/(1+demand/1000))+"s"}}/>;
  }
  return <div className={s.page}>
    <Link href="/roadmap#concept-4">← Roadmap</Link> <small> / Concept experiment</small>
    <h1>Vertical vs horizontal scaling</h1>
    <p>Keep up with <strong>2,000 requests per second</strong> without making users wait. Try a bigger server, more servers, or both.</p>
    <section className={s.board}>
      <div className={s.controls}>
        <label>Traffic <strong>{fmt(demand)}/s</strong><input aria-label="Requests per second" type="range" min="100" max="4000" step="100" value={demand} onChange={e=>edit(d,selected,+e.target.value,0)}/></label>
        <button onClick={()=>edit(d,selected,2000,0)}>2,000/s</button>
        <button onClick={()=>{edit(d,selected,rate,8);run(true)}} disabled={!!spike}>{spike?"Spike · "+(spike/4)+"s":"Spike to 4,000/s"}</button>
        <button className={s.accent} onClick={()=>run(!running)}>{running?"Pause":"Resume"}</button>
      </div>
      <div className={s.stats}>
        <div>Incoming/s<strong>{fmt(demand)}</strong></div>
        <div>Completed/s<strong>{fmt(f.completed)}</strong></div>
        <div>Waiting now<strong className={f.waiting>10?s.warn:""}>{fmt(f.waiting)}</strong></div>
        <button onClick={()=>toggle(!details)} aria-expanded={details}>{details?"Less detail":"More metrics"}</button>
      </div>
      {more && <div className={s.extra}>
        <span>95% finished within <b>{f.p95?fmt(f.p95)+" ms":"—"}</b></span>
        <span className={f.failed?s.warn:""}>{fmt(f.failed)} failed/s</span>
        <span>{total?(100*f.completed/total).toFixed(2)+"% success":"No outcomes yet"}</span>
        {details && <small>Only finished requests count toward success and timing. Waiting requests still need service.</small>}
      </div>}
      <div className={s.hint} role="status"><strong>{!running?"Paused · Resume to see changes":idle?"Idle server ·":goal?"Goal reached · 2,000/s or more":loaded?"Under load ·":"Explore ·"}</strong> {hint} <a href="#compare">Save or compare ↓</a></div>
      <div className={s.workspace}>
        <div className={s.field}>
          <div className={s.row}><button disabled={servers.length>=8} onClick={addServer}>+ Server</button>
            {!lb && <button onClick={addBalancer}>+ Load balancer</button>}
            {lb&&idle&&<button className={s.accent} onClick={connectAll}>Connect all</button>}
            <small>{(serial>1||lb||servers[0].cores!==2||details)&&"$"+cost(d)+"/mo · "}{running?"● Live":"Paused"} · last second</small></div>
          <div className={s.canvas} data-compact={compact} style={{height:Math.max(200,servers.length*(compact?46:100))}}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {lb && wire("lb",10,50,41,lb.online)}
              {servers.map((n,i)=>routed(d,n)&&wire(n.id,lb?41:10,100*(i+.5)/servers.length,81,n.online&&(!lb||lb.online)))}
            </svg>
            <div className={s.users}><Users size={22}/>Users<span>{fmt(demand)}/s</span></div>
            {lb && <button className={s.lb} data-status={!lb.online?"offline":f.metrics.lb.backlog>10?"hot":"healthy"} aria-pressed={!target} onClick={()=>set({...state,selected:"lb"})}><Network size={18}/>{lb.online?"Balancer":"Offline"}<span>{fmt(lb.capacity)}/s</span>{meter("lb",500)}</button>}
            {servers.map((n,i)=><button key={n.id} style={{top:100*(i+.5)/servers.length+"%"}} className={s.server} data-status={!n.online?"offline":!routed(d,n)?"idle":f.metrics[n.id].backlog>10?"hot":"healthy"} aria-pressed={selected===n.id} onClick={()=>set({...state,selected:n.id})}>
              <b><ServerIcon size={15}/>{n.id} · {!n.online?"Offline":!routed(d,n)?"Idle":n.cores+" cores"}</b>
              {!compact&&<span>{fmt(capacity(n))}/s capacity</span>}{meter(n.id,3000)}</button>)}
          </div>
        </div>
        <aside className={s.inspector}>
          {target?<><h2>Server {target.id}</h2>
            <p>Scale up vertically. Each CPU core handles 250 requests/s in this model.</p>
            <div className={s.row}>{[2,4,8,16].map(c=><button key={c} aria-label={c+" cores"} aria-pressed={target.cores===c} onClick={()=>change({cores:c})}>{c}</button>)}</div>
            <p>{target.cores} × 250 = <strong>{fmt(capacity(target))}/s</strong> · {target.cores*2} GB RAM · ${target.cores*20}/mo</p>
            {lb?<button onClick={()=>change({connected:!target.connected})}>{target.connected?"Disconnect from":"Connect to"} balancer</button>:!routed(d,target)&&<button onClick={addBalancer}>Add load balancer</button>}
            <div className={s.row}><button onClick={()=>change({online:!target.online})}>{target.online?"Fail server":"Restore server"}</button>
              {servers.length>1 && <button onClick={()=>{const rest=servers.filter(n=>n!==target);edit({...d,servers:rest},rest[0].id)}}>Remove</button>}</div>
            <small>Scale out horizontally by adding servers and sharing traffic through a load balancer.</small></>:lb&&<>
            <h2>Load balancer</h2><p>Requests take turns across connected, healthy servers. Even small servers get an equal share.</p>
            <label>Capacity per second <select value={lb.capacity} onChange={e=>edit({...d,lb:{...lb,capacity:+e.target.value}})}>{[1000,2000,4000,8000].map(c=><option key={c} value={c}>{fmt(c)}</option>)}</select></label>
            <div className={s.row}>
            <button onClick={()=>edit({...d,lb:{...lb,online:!lb.online}})}>{lb.online?"Fail balancer":"Restore balancer"}</button></div>
            <button onClick={()=>edit({servers},servers[0].id)}>Remove · route to {servers[0].id}</button></>}
        </aside>
      </div>

    </section>
    <Designs design={d} reset={()=>{toggle(false);set(initial());run(true)}}/>
    <Challenges design={d}/>
    <p><Link href="/experiments/load-balancing">Next experiment · Load balancing →</Link></p>
    <details className={s.panel}><summary>When would I choose a bigger server or more servers?</summary>
      <p>Think of a shop with one checkout. A faster checkout can serve more people, but closing it stops the whole line. That’s the risk of scaling vertically.</p>
      <p>Opening more checkouts is horizontal scaling. A load balancer directs new arrivals. If one checkout closes, the others need enough spare capacity to keep up.</p>
      <p>Try comparing one eight-core server with four two-core servers. Both offer the same total processing capacity. Fail one server and watch what remains.</p>
    </details>
    <details className={s.panel}><summary>How to read the simulation</summary>
      <p>Dots show the direction of traffic. Amber bars show waiting requests. Full queues reject new arrivals. Each server holds 3,000 waiting requests and the balancer holds 500. Requests expire after 4 seconds in a queue. Disconnecting lets existing work finish. Failure drops it immediately.</p>
      <p>Success counts completed responses among all outcomes in the last second. 95% of successful requests finished within the p95 time. Waiting is a snapshot and can include a few requests between processing steps.</p>
      <p>This model assumes independent requests, 250 requests/s per core, 4 ms of server work and 1 ms each for entry and balancing. RAM scales with CPU. Changes and health checks are instant. Illustrative monthly costs include offline machines at $20 per core and $20 per balancer.</p>
    </details>
  </div>;
}
