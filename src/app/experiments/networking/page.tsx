"use client";

import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import {Globe,Monitor,Server,ArrowRight,RotateCcw} from "lucide-react";
import {Primer} from "@/components/learning/Primer";
import {useHistory} from "@/components/learning/history";
import {visitSteps,stages,type Fault,type Reuse} from "@/simulation/networking";
import {exchange,guide,terms,type Term} from "./guide";
import s from "./networking.module.css";

const faults:Record<Fault,string>={
  none:"Healthy site",dns:"Remove DNS record",offline:"Take server offline",
  certificate:"Wrong certificate",app:"Break app lookup"
};
function visit(code:string,fault:Fault,playing=false,reuse:Reuse="fresh"){
  return {code,fault,reuse,hops:visitSteps(code,fault,reuse),index:0,playing};
}
export default function Networking(){
  const board=useRef<HTMLElement>(null);
  const modal=useRef<HTMLDialogElement>(null);
  const [term,select]=useState<Term>("Browser");
  const [title,analogy,why,experiment]=guide[term];
  const [code,type]=useState("summer");
  const [site,configure]=useState<Fault>("none");
  const [run,set]=useState<ReturnType<typeof visit>>();
  const {records}=useHistory();
  const hop=run?.hops[run.index];
  const done=!!run&&run.index===run.hops.length-1;
  const playing=!!run?.playing&&!done;
  const seen=run?.hops.slice(0,run.index+1)??[];
  const received=seen.some(h=>h.direction==="send");
  const resolved=seen.some(h=>h.direction==="answer"&&!h.failed);
  const skip=run?.hops[0].stage??0;
  const lookup=hop?.stage===0;
  const path=code.trim();
  const valid=/^[a-zA-Z0-9_-]{1,24}$/.test(path);
  useEffect(()=>{
    if(!playing) return;
    const timer=setTimeout(()=>set(old=>old===run&&old?{...old,index:old.index+1}:old),5000);
    return ()=>clearTimeout(timer);
  },[playing,run]);
  function reveal(){
    requestAnimationFrame(()=>{
      const bounds=board.current?.getBoundingClientRect();
      if(bounds&&(bounds.top<60||bounds.bottom>window.innerHeight))
        board.current?.scrollIntoView({block:"start"});
    });
  }
  function explain(key:Term){
    if(run)set({...run,playing:false});
    select(key);
    modal.current?.showModal();
  }
  function start(value=path,fault:Fault=site,auto=false,reuse:Reuse="fresh"){
    configure(fault);
    type(value);
    set(visit(value,fault,auto,reuse));
    reveal();
  }
  function step(delta:number){
    if(!run){if(valid){set(visit(path,site,false));reveal()}return}
    set({...run,index:Math.min(run.hops.length-1,Math.max(0,run.index+delta)),playing:false});
  }
  const state=hop?.failed?"failed":done?"done":"active";
  return <div className={s.page}>
    <Link href="/roadmap#concept-1">← Roadmap</Link> <small> / Foundations · 01</small>
    <h1>What happens when you open a link?</h1>
    <p>Think of a phone call. Look up a number, connect, check who answered, then ask a question and get a reply.</p>
    <section ref={board} className={s.work} data-state={state} data-playing={playing}>
      <form className={s.address} onSubmit={e=>{e.preventDefault();if(valid)start(path,run?.fault)}}>
        <label><Globe size={17}/> https://sf.test/<input aria-label="Short code" value={code} maxLength={24} spellCheck={false} autoCapitalize="none" onChange={e=>{type(e.target.value);set(undefined)}}/></label>
        <button className={s.primary} disabled={!valid}>Open link <ArrowRight size={16}/></button>
      </form>
      {!valid&&<p role="alert">Enter a short code using letters, numbers, underscores or dashes.</p>}
      <div className={s.samples}>Try a code {["summer","winter","missing"].map(value=>
        <button key={value} aria-pressed={path===value} onClick={()=>start(value,run?.fault)}>/{value}</button>)}
        <small>{site==="none"?"Simulated site · stays in this tab":"Active change · "+faults[site]}</small>
      </div>
      {skip>0&&<div className={s.reused}>{skip===1?"Repeat visit · The browser remembers the address. It still needs a new secure connection.":"Repeat visit · The secure connection is still open. The browser can ask again immediately."}</div>}
      <div className={s.map}>
        <button className={s.browser} onClick={()=>explain("Browser")}><Monitor size={24}/><b>Browser</b><small>{hop?.status?"HTTP "+hop.status:hop?.failed?"Stopped":!hop?"Ready":received?"Waiting for reply":"Opening link"}</small></button>
        <div className={s.lines}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 50 C42 50 50 24 100 24"/>
            <path d="M0 50 C42 50 50 76 100 76"/>
            {hop&&<path key={run?.index+"-"+hop.direction} className={s.moving} data-direction={hop.direction} d={lookup?"M0 50 C42 50 50 24 100 24":"M0 50 C42 50 50 76 100 76"}/>}
          </svg>
          {hop&&<span className={lookup?s.top:s.bottom}>{({lookup:"sf.test? →",answer:hop.failed?"← Unknown":"← 192.0.2.10",handshake:hop.stage===1?"↔ TCP":hop.failed?"← Wrong ID":"↔ TLS",send:hop.detail+" →",return:"← HTTP "+hop.status,stop:"No answer"})[hop.direction]}</span>}
        </div>
        <div className={s.targets}>
          <button onClick={()=>explain("DNS")} data-focus={lookup}><Globe size={19}/><b>DNS</b><small>{skip?"Lookup skipped":resolved?"192.0.2.10":lookup&&hop?.failed?"No address":"Finds the address"}</small></button>
          <button onClick={()=>explain("Server")} data-focus={!!hop&&!lookup}><Server size={19}/><b>Web server</b><small>{received?"Got GET /"+run?.code:"No web request yet"}</small></button>
        </div>
      </div>
      <ol className={s.stages}>{stages.map((name,i)=><li key={name} data-stage={i<skip?"skipped":!hop||i>hop.stage?"future":i<hop.stage?"past":state}>
        <button onClick={()=>explain(terms[i])}><b>{i<skip?"Skipped":hop&&i<hop.stage?"✓":i+1} · {name}</b><small>{i===4?"Status code":terms[i]} ⓘ</small></button></li>)}</ol>
      <div className={s.note} aria-live="polite">
        <h2>{hop?.title??"Start with /summer"}</h2>
        {hop&&<code>{exchange(hop)}</code>}
        <p>{hop?.explanation??"Open the link, then use Next step at your own pace. Select any component or stage to see what it does and why it matters."}</p>
        {hop?.direction==="answer"&&!hop.failed&&<button className={s.ip} onClick={()=>explain("IP")}>What’s an IP address?</button>}
      </div>
      <div className={s.controls}>
        <button disabled={!run||!run.index} onClick={()=>step(-1)}>Back</button>
        <button className={s.primary} onClick={()=>step(1)} disabled={done||!valid}>Next step</button>
        <button disabled={!valid} onClick={()=>!run||done?start(path,site,true,run?.reuse):set({...run,playing:!playing})}>{playing?"Pause":done?"Replay":"Auto play"}</button>
        {run&&<button onClick={()=>start(path,site,false,run.reuse)}>Restart</button>}
        {site!=="none"&&<button disabled={!valid} className={s.primary} onClick={()=>start(path,"none")}>Fix site & retry</button>}
        {hop?.status===404&&<button className={s.primary} onClick={()=>start("summer")}>Try /summer</button>}
        <button className={s.reset} onClick={()=>{type("summer");configure("none");set(undefined)}}><RotateCcw size={14}/> Reset</button>
      </div>
    </section>
    <dialog ref={modal} className={s.guide} aria-labelledby="guideTitle">
      <small>Think of a phone call</small>
      <h2 id="guideTitle">{title}</h2>
      <strong>{analogy}</strong><p>{why}</p>
      <p><b>Try it · </b>{experiment}</p>
      <button className={s.primary} onClick={()=>modal.current?.close()}>Back to the link</button>
    </dialog>
    <section className={s.try}>
      <h2>Where does the journey stop?</h2>
      <p>Pick a change to start a fresh visit. Step forward to find out if the app receives the code.</p>
      <div className={s.controls}>{(Object.keys(faults) as Fault[]).map(f=>
        <button key={f} disabled={!valid} aria-pressed={f===site} onClick={()=>start(path,f)}>{faults[f]}</button>)}</div>
    </section>
    <details><summary>Optional · Why can a repeat visit be faster?</summary>
      <p>Calling again can be quicker if the number is saved. If you’re still on the call, you can ask another question straight away.</p>
      <p>Try the same link with a saved address or an open connection from a previous visit to sf.test. Watch for skipped stages. Both still need a fresh HTTP request here.</p>
      {site!=="none"&&<p>These examples restore the healthy site first.</p>}
      <div className={s.controls}>{(["fresh","address","connection"] as const).map((mode,i)=>
        <button key={mode} disabled={!valid} aria-pressed={run?.reuse===mode&&site==="none"} onClick={()=>start(path,"none",false,mode)}>{["First visit","Saved address","Open connection"][i]}</button>)}</div>
      <p>Saved addresses expire and servers can close connections. Open link always starts from scratch.</p>
    </details>
    <details><summary>What does the browser actually send?</summary>
      <p>In <b>https://sf.test/summer</b>, HTTPS means a secure web request, <b>sf.test</b> names the site and <b>/summer</b> is the path. DNS looks up the site name. The app reads the path.</p>
      <p>The messages summarize a simplified HTTPS visit over TCP. The browser and server can read the encrypted messages shown here. Playback speed is for reading, not a latency measurement. The two sample links are separate from your URL Shortener lab.</p>
    </details>
    <div className={s.footer}><Primer concept step="0A" label={records.foundations?.includes("0A")?"Review primer":"Check your understanding"}/>
      <Link href="/experiments/throughput">Next · Requests, latency & throughput →</Link></div>
  </div>;
}
