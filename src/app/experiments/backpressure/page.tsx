"use client";

import Link from "next/link";
import {useCallback,useEffect,useState} from "react";
import {Users,Server,Shield,RotateCcw} from "lucide-react";
import {createBurst,example,modes,senders,defaults,presets,bufferSize,burstSeconds,type Frame,type Mode,type Settings} from "@/simulation/backpressure";
import {RequestReplay,useRequestReplay} from "@/components/simulator/RequestReplay";
import s from "./page.module.css";

const fmt=(n:number)=>Math.round(n).toLocaleString("en-US");
const ms=(n:number|null)=>n===null?"—":fmt(n)+" ms";
const edges=[["sender","entry"],["entry","app"]] as const;
const choices=Object.keys(modes) as Mode[];
const descriptions={
  all:"Accept every click. Will everyone get a fast reply?",
  reject:"Rate limiting refuses excess clicks immediately. How long will admitted visitors wait?",
  buffer:"Give the service a fixed number of waiting places. Will this burst fit?",
  slow:"Backpressure asks the sender to slow down. Will visitors get faster replies or just wait elsewhere?"
};
function explain(f:Frame){
  if(!f.second)return descriptions[f.mode];
  if(f.dropped)return <><b>The sender ran out of space.</b> {fmt(f.dropped)} clicks never left the sender. Even a cooperative client needs a plan when its own line fills.</>;
  if(f.mode==="slow"&&f.sender==="ignore"&&f.overflow)return <><b>Slowdown ignored.</b> The sender kept submitting. With no service queue, {fmt(f.overflow)} clicks got 503 errors. Public browsers cannot always be paced together.</>;
  if(f.denied)return <><b>429 · Too many requests.</b> Successful visitors waited {ms(f.mean)} on average. A public API can keep those replies fast by refusing {fmt(f.denied)} excess clicks. They would need to retry later.</>;
  if(f.overflow)return <><b>503 · Queue overflow.</b> {fmt(f.overflow)} clicks failed after the service ran out of places. A small buffer can absorb a brief rush. {f.buffer<12000?"Try increasing only the line size.":"Try lowering the incoming rate."}</>;
  if(f.rate<=f.capacity)return "The app can handle every arrival. Try more clicks per second without changing app capacity.";
  if(f.done)return f.mode==="slow"?"Every click finished. Pacing protects the service, but visitors still waited at the sender. This works for cooperating producers like upload clients.":
    f.mode==="buffer"?"The line absorbed the whole spike. Useful for delayed work such as email delivery. A longer rush could still fill it.":"Everyone got a reply, but a long wait can make a link feel broken. Try Rate limit and compare successful waits with rejected clicks.";
  if(f.second>=burstSeconds)return f.queue+f.held===0?"The line has cleared. The last replies are still on their way.":"The spike ended. Watch the remaining clicks drain from "+(f.held?"the sender.":"the service queue.");
  if(f.mode==="slow")return "The sender holds "+fmt(f.held)+" clicks until the app has room. The visitor’s clock is already running.";
  return fmt(f.rate-f.capacity)+" extra clicks arrive each second. Watch the service line and the visitor’s wait grow together.";
}

function begin(mode:Mode,settings:Settings){
  const run=createBurst(mode,"viral",settings);
  return {run,f:run.view(),playing:false,frames:[] as ReturnType<typeof example>};
}
function name(f:Frame){
  if(f.mode==="buffer")return "Queue · "+fmt(f.buffer);
  if(f.mode==="slow")return f.sender==="cooperative"?"Backpressure":f.sender==="finite"?"Sender · 2,000":"Ignores slowdown";
  return modes[f.mode];
}
type Trial={peak:Frame;end?:Frame};
function Comparison({rows}:{rows:Trial[]}){
  const all=rows.find(r=>r.peak.mode==="all")?.end;
  const paced=rows.find(r=>r.peak.mode==="slow"&&r.peak.sender==="cooperative")?.end;
  const limited=rows.find(r=>r.peak.mode==="reject")?.end;
  const queues=rows.flatMap(r=>r.end?.mode==="buffer"?[r.end]:[]).sort((a,b)=>a.buffer-b.buffer);
  const small=queues[0],large=queues.at(-1);
  const local=rows.find(r=>r.peak.mode==="slow"&&r.peak.sender==="finite")?.end;
  return <section className={s.panel}>
    <h2>Same {fmt(rows[0].peak.intended)} clicks · different outcomes</h2>
    <p>Lines are measured when the four-second spike ends. Let each run finish to compare the final results.</p>
    <div className={s.scroll}><table>
      <thead><tr><th>Strategy</th><th>At sender · 4 s</th><th>In line · 4 s</th><th>Avg. wait</th><th>Last outcome</th><th>Finished</th><th>Rejected</th><th>Lost locally</th></tr></thead>
      <tbody>{rows.map(({peak:p,end:e})=><tr key={name(p)}><th>{name(p)}</th><td>{fmt(p.held)}</td><td>{fmt(p.queue)}</td>
        <td>{e?ms(e.mean):"—"}</td><td>{e?((e.completionMs??0)/1000).toFixed(3)+" s":"Incomplete"}</td>
        <td>{e?fmt(e.finished):"—"}</td><td>{e?fmt(e.rejected):"—"}</td><td>{e?fmt(e.dropped):"—"}</td></tr>)}</tbody>
    </table></div>
    {all&&paced&&paced.rate>paced.capacity&&<p><b>Same wait, different location.</b> Accept all averaged {ms(all.mean)}. Backpressure averaged {ms(paced.mean)}, including {ms(paced.senderMean)} before submission.</p>}
    {limited&&limited.denied>0&&<p><b>Fast for those admitted.</b> The limiter kept the average successful wait at {ms(limited.mean)} and refused {fmt(limited.denied)} clicks.</p>}
    {large&&small.rejected>large.rejected&&<p><b>Shorter line, fewer replies.</b> With {fmt(small.buffer)} places the successful wait averaged {ms(small.mean)}, compared with {ms(large.mean)} for {fmt(large.buffer)} places. The smaller queue turned away {fmt(small.rejected-large.rejected)} more clicks.</p>}
    {local&&local.dropped>0&&<p><b>Zero service rejections can hide losses.</b> The limited sender ran out of room before it could submit {fmt(local.dropped)} clicks.</p>}
    <details><summary>All counts at second four</summary><div className={s.scroll}><table>
      <thead><tr><th>Policy</th><th>Submitted</th><th>In progress</th><th>Finished</th><th>Rejected</th><th>Lost locally</th></tr></thead>
      <tbody>{rows.map(({peak:p})=><tr key={name(p)}><th>{name(p)}</th>{[p.submitted,p.active,p.finished,p.rejected,p.dropped].map((v,i)=><td key={i}>{fmt(v)}</td>)}</tr>)}</tbody>
    </table></div></details>
  </section>;
}

function NumberChoice({label,value,choices,onChange}:{label:string;value:number;choices:number[];onChange:(v:number)=>void}){
  return <label>{label} <select value={value} onChange={e=>onChange(+e.target.value)}>
    {choices.map(n=><option key={n} value={n}>{fmt(n)}</option>)}
  </select></label>;
}

export default function Backpressure(){
  const [state,set]=useState(()=>begin("all",defaults));
  const {run,f,playing,frames}=state;
  const {mode,rate,capacity,buffer,sender,second}=f;
  const [rows,save]=useState<Trial[]>([]);
  const player=useRequestReplay(frames);
  const active=player.current?.node;
  const scale=Math.max(1,(rate-capacity)*burstSeconds);
  const advance=useCallback((again:boolean)=>{
    const next=run.tick();
    if(next.second===burstSeconds||next.done)save(old=>{
      const index=old.findIndex(row=>name(row.peak)===name(next));
      const trial=next.done?{peak:old[index]?.peak??next,end:next}:{peak:next};
      return index<0?[...old,trial]:old.map((row,i)=>i===index?trial:row);
    });
    set(old=>old.run===run?{run,f:next,playing:again&&!next.done,frames:[]}:old);
    return next;
  },[run]);
  useEffect(()=>{
    if(!playing)return;
    const timer=setTimeout(()=>advance(true),1000);
    return ()=>clearTimeout(timer);
  },[playing,advance,second]);
  function restart(key:Mode,patch:Partial<Settings>={}){
    const settings={rate,capacity,buffer,sender,...patch};
    if(settings.rate!==rate||settings.capacity!==capacity)save([]);
    set(begin(key,settings));
  }
  function trace(success=false){
    const frame=second?f:advance(false);
    set({run,f:frame,playing:false,frames:example(frame,success?frame.success:undefined)});
    player.start();
  }
  const line=(n:number,max:number,label:string)=><>
    <b>{fmt(n)}</b><small>{label}</small>
    <progress aria-label={label} value={n} max={max}/>
  </>;
  const flowing=playing&&second<=burstSeconds;
  const refused=flowing&&(f.errors>0||f.dropped>0);
  return <div className={s.page}>
    <Link href="/roadmap#concept-7">← Roadmap</Link><small> / Traffic management · 07</small>
    <h1>Rate limiting &amp; backpressure</h1>
    <p>Everyone opens <b>sf.test/summer</b>. The cache is warm. {rate>capacity?<>Where do the extra <b>{fmt(rate-capacity)} clicks each second</b> go?</>:"Can this app keep up with the spike?"}</p>
    <section className={s.board}>
      <div className={s.tabs}>{choices.map(key=><button key={key} aria-pressed={key===mode} onClick={()=>{if(key!==mode)restart(key)}}>{modes[key]}</button>)}</div>
      <div className={s.tools}>
        <NumberChoice label="Clicks/s" value={rate} choices={[1000,1500,2000,2500,3000,4000,5000,6000]} onChange={rate=>restart(mode,{rate})}/>
        <NumberChoice label="App capacity/s" value={capacity} choices={[1000,2000,3000,4000,5000]} onChange={capacity=>restart(mode,{capacity})}/>
        {mode==="buffer"&&<NumberChoice label="Queue places" value={buffer} choices={[500,1000,2000,4000,8000,12000]} onChange={buffer=>restart(mode,{buffer})}/>}
        {mode==="slow"&&<label>Sender <select value={sender} onChange={e=>restart(mode,{sender:e.target.value as Settings["sender"]})}>
          {Object.entries(senders).map(([key,value])=><option key={key} value={key}>{value}</option>)}
        </select></label>}
      </div>
      <div className={s.tools}>
        <button className={s.primary} disabled={player.busy} onClick={()=>{
          if(f.done)set({...begin(mode,{rate,capacity,buffer,sender}),playing:true});
          else if(playing)set({...state,playing:false});
          else advance(true);
        }}>{playing?"Pause run":f.done?"Run again":second?"Resume":"Run spike"}</button>
        <button disabled={f.done||player.busy} onClick={()=>advance(false)}>+1 second</button>
        <button onClick={()=>{save([]);set(begin("all",defaults))}}><RotateCcw size={14}/>Reset</button>
        <small>{!second?"4-second spike":f.done?"Done · "+((f.completionMs??0)/1000).toFixed(3)+" s":second+" s · "+(second<4?"Spike":"Draining")} · {fmt(f.offered)} of {fmt(f.intended)} clicks</small>
      </div>
      <RequestReplay motion={player} edges={edges} className={s.scene}>
        <article data-node="sender" data-active={active==="sender"}>
          <Users/><strong>Sender</strong>
          {line(f.held,mode==="slow"&&sender==="finite"?bufferSize:scale,"waiting to send")}
          {playing&&(flowing||f.held>0||f.submitted>f.capacity*burstSeconds&&mode==="slow"&&f.replies>0&&sender!=="ignore")&&<i className={s.forward}/>}
          {flowing&&f.held>0&&<i className={s.hold}/>}
          {refused&&f.dropped>0&&<i className={s.lost}/>}
        </article>
        <article data-node="entry" data-active={active==="entry"}>
          <Shield/><strong>{mode==="reject"?"Rate limiter":mode==="slow"?"Flow control":"Service queue"}</strong>
          {mode==="reject"?line(f.denied,f.intended,"refused · 429"):line(f.queue,mode==="buffer"?buffer:scale,mode==="buffer"?"of "+fmt(buffer)+" waiting":"waiting at service")}
          {playing&&f.replies>0&&<i className={s.forward}/>}
          {flowing&&f.queue>0&&<i className={s.hold}/>}
          {refused&&f.errors>0&&<i className={s.reject}/>}
          {playing&&f.held>0&&<i className={s.credit}/>}
        </article>
        <article data-node="app" data-active={active==="app"}>
          <Server/><strong>App + cache</strong>
          <b>{fmt(f.replies)}/s</b><small>replies · last second</small>
          <progress aria-label="Throughput relative to capacity" max={capacity} value={f.replies}/>
        </article>
      </RequestReplay>
      <div className={s.counts}>
        <div>Submitted<b>{fmt(f.submitted)}</b></div><div>In progress<b>{fmt(f.active)}</b></div>
        <div>Finished<b>{fmt(f.finished)}</b></div><div>Rejected<b data-error={!!f.rejected}>{fmt(f.rejected)}</b></div>
        {mode==="slow"&&<div>Lost locally<b data-error={!!f.dropped}>{fmt(f.dropped)}</b></div>}
      </div>
      <div className={s.wait}>Avg. visitor wait <b>{ms(f.mean)}</b>
        <small>{f.mean!==null&&f.senderMean!==null?ms(f.senderMean)+" at sender + "+ms(f.mean-f.senderMean)+" after sending · successful visits":"From click to successful redirect"}</small>
      </div>
      <div className={s.note} role="status" data-error={player.current?.error}>{player.current?.label??explain(f)}</div>
      <div className={s.tools}>
        {player.current?<>{player.controls}<button onClick={()=>set({...state,frames:[]})}>Return to totals</button></>:
          <><button onClick={()=>trace()}>{f.refusal?"Follow a failed click":"Follow one click"}</button>
          {f.refusal&&f.success&&<button onClick={()=>trace(true)}>Follow a success</button>}
          <small>{second?"Replay pauses the run":"Starts with one second of traffic"}</small></>}
      </div>
    </section>
    {rows.length>0&&<Comparison rows={rows}/>}
    <details><summary>What should I try next?</summary>
      <p>Switch policies to restart the same spike. Try a small queue with 2,500 clicks/s and app capacity 2,000/s. Does a 2,000-place line fit? Change only its size to 1,000.</p>
      <p>Try Backpressure with each sender. A delivery van can wait at the depot instead of joining a line at a full dock. Independent browsers may ignore a shared slowdown signal. Even a cooperating client can run out of space.</p>
      <p>Changing traffic or app capacity clears the comparison. These presets change both.</p>
      <div className={s.tools}><button onClick={()=>restart(mode,presets.small)}>Small · 1,500 → 1,000/s</button><button onClick={()=>restart(mode,presets.viral)}>Viral · 5,000 → 2,000/s</button></div>
    </details>
    <details><summary>How to read the simulation</summary>
      <p>Green dots move forward, amber dots wait, blue dots grant permission and red dots show failures. Dots illustrate traffic. Counts show exact totals. Submitted includes rejected attempts. Locally lost clicks never leave the sender.</p>
      <p>Accept all and the cooperative sender reserve room for this entire burst. The limited sender has 2,000 places. Rate limit uses a shared token bucket refilled each millisecond. Backpressure grants one millisecond of app capacity at a time. Ignoring it sends excess requests to a service with no queue.</p>
      <p>Every successful lookup uses the cached redirect to example.com/beach. The example replays a recorded outcome in slow motion. The average excludes failures and clicks still waiting. Last outcome measures time from the start of the spike until the final response or loss.</p>
    </details>
    <nav><Link href="/experiments/caching">← Caching</Link><Link href="/experiments/indexing">Next · Database indexing →</Link></nav>
  </div>;
}
