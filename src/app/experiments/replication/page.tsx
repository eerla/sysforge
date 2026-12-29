"use client";

import Link from "next/link";
import {useMemo,useState} from "react";
import {Database,Globe,RotateCcw} from "lucide-react";
import {RequestReplay,useRequestReplay} from "@/components/simulator/RequestReplay";
import {createReplication,capacity,burst,type Delay,type Frame,type Site} from "@/simulation/replication";
import s from "./page.module.css";

const edges=[["visitor","primary"],["visitor","replica"],["primary","replica"]] as const;
const fmt=(n:number)=>n.toLocaleString("en-US");

export default function Replication(){
  const [version,reset]=useState(0);
  return <Experiment key={version} reset={()=>reset(version+1)}/>;
}

function Experiment({reset}:{reset:()=>void}){
  const [lab]=useState(createReplication);
  const [frames,setFrames]=useState<Frame[]>([]);
  const [delay,setDelay]=useState<Delay>(3);
  const [wait,setWait]=useState(false);
  const [share,split]=useState(true);
  const [rate,setRate]=useState(1600);
  const player=useRequestReplay(frames,1050);
  const {busy}=player;
  const view=player.current??lab.initial;
  const {primary,replica,pending,now}=view;
  const shared=!!replica&&share;
  const next=pending[0];
  const receipt=view.receipt;
  const saving=receipt&&!receipt.confirmed;
  const remaining=next?next.due-now:0;
  const progress=next&&next.due>next.sent?100*(now-next.sent)/(next.due-next.sent):100;
  const [single,half]=useMemo(()=>[burst(rate),burst(rate/2)],[rate]);
  const sample=shared?half:single;
  const copies=shared?2:1;
  const waiting=sample.waiting*copies;
  function run(sequence:Frame[]){
    setFrames(sequence);
    player.start();
  }
  function card(site:Site){
    const record=view[site];
    const behind=record&&record.version<primary.version;
    const active=site==="primary"||shared;
    const load=active?Math.round(sample.utilization*100):0;
    return <article data-node={site} data-active={view.node===site} data-behind={behind}>
      <h2><Database size={17}/>{site==="primary"?"Primary":"Read replica"}</h2>
      <small>{site==="primary"?"Accepts changes and reads":"A copy that answers reads"}</small>
      {record?<><strong>{record.value}</strong>
        <small>Version {record.version} · {behind?"Behind":"Up to date"}</small>
        <div className={s.load}>
          {fmt(active?sample.arrivals:0)} reads/s · {load}% busy
          <div><i style={{width:load+"%"}} data-over={active&&sample.waiting>0}/></div>
        </div>
        <button disabled={busy} onClick={()=>run(lab.read(site))}>Read {site} ({view.reads[site]})</button>
      </>:<><p>Share the load by copying the same links.</p>
        <button className={s.main} disabled={busy} onClick={()=>run(lab.add())}>Add read replica</button></>}
    </article>;
  }

  return <main className={s.page}>
    <Link href="/roadmap#concept-9">← Roadmap</Link> <small> / Data &amp; storage · 09</small>
    <h1>Replication</h1>
    <p>The index finds <b>/summer</b> quickly. Can a second database serve more visitors and still give everyone the latest link?</p>
    <section>
      <div className={s.row}>
        <label>Traffic <select disabled={busy} value={rate} onChange={e=>setRate(Number(e.target.value))}>
          {[800,1600,2400].map(n=><option key={n} value={n}>{fmt(n)} reads/s</option>)}
        </select></label>
        {replica&&<label>Send reads to <select disabled={busy} value={share?"both":"primary"} onChange={e=>split(e.target.value==="both")}>
          <option value="both">Both, taking turns</option><option value="primary">Primary only</option>
        </select></label>}
        <button onClick={reset}><RotateCcw size={14}/> Reset</button>
      </div>
      <div className={s.summary} aria-live="polite">
        <span>Replies in 1s <b>{shared&&fmt(single.successes)+" → "}{fmt(sample.successes*copies)}</b></span>
        <span>Backlog <b>{shared&&fmt(single.waiting)+" → "}{fmt(waiting)}</b></span>
        <small>{shared?"Primary alone → shared":"Primary alone"} · {fmt(sample.pending*copies)} unfinished now
          {waiting>0?(shared?" · Both overloaded":" · Reads piling up"):" · No queue buildup"}</small>
      </div>
      <div className={s.note} data-stale={view.stale} role="status">{view.label}</div>
      <RequestReplay edges={edges} motion={player} className={s.scene}>
        <article data-node="visitor" data-active={view.node==="visitor"} data-behind={view.stale}>
          <button disabled={busy} onClick={()=>run(lab.open(shared))}><Globe size={16}/> Open /summer</button>
          <small>{view.answer?"302 → "+view.answer+(view.stale?" · Old version":" · Latest"):"Visitor"}</small>
        </article>
        {card("primary")}{card("replica")}
        {replica&&<div className={s.travel} data-moving={!!next}>
          {next?<><b>v{next.version} →</b><div><i style={{left:progress+"%"}}/></div><span>{remaining}s left</span></>:"In sync"}
        </div>}
      </RequestReplay>
      {frames.length>0&&<div className={s.row}>{player.controls}</div>}
      {next&&<div className={s.clock}>
        <span>Replication lag · {pending.length} pending · Time {now}s</span>
        <button className={s.main} disabled={busy} onClick={()=>run(lab.advance())}>Advance 1 second</button>
      </div>}
      <div className={s.row}>
        <button className={replica&&!next?s.main:undefined} disabled={busy||saving}
          onClick={()=>run(lab.write(delay,wait))}>Change /summer to {primary.value==="/beach"?"/mountains":"/beach"}</button>
        {replica&&<>
          <label>Copy delay <select disabled={busy||!!next} value={delay} onChange={e=>setDelay(Number(e.target.value) as Delay)}>
            <option value={3}>3 seconds</option><option value={0}>Instant (ideal)</option>
          </select></label>
          <label>Confirm save <select disabled={busy||!!next} value={wait?"both":"primary"} onChange={e=>setWait(e.target.value==="both")}>
            <option value="primary">After primary</option><option value="both">After both copies</option>
          </select></label>
        </>}
      </div>
      {receipt&&<div className={s.note} data-stale={saving}>
        {saving?"Saving v"+receipt.version+"… Waiting for the replica. Advance time to finish.":
          "Saved v"+receipt.version+" in "+fmt(receipt.primaryMs+receipt.waitMs)+" ms · "+receipt.primaryMs+" ms on primary + "+fmt(receipt.waitMs)+" ms waiting for the copy."}
      </div>}
      {replica&&<p className={s.tip}>{next?"The clock is paused. Open the link without moving time, or advance one second to move the update.":
        delay===0?"Instant copying assumes zero travel time. Try 3 seconds and confirm after both copies to see the cost.":
        wait?"The editor waits for the copy. Other visitors can still read while the save is pending.":
        "The editor gets a quick confirmation. Until the copy catches up, a visitor may see the old link."}</p>}
    </section>
    <details><summary>How do the traffic test and clock work?</summary>
      <p>Each database can start {fmt(capacity)} reads per second. The bars show how much of that capacity it used. Changing traffic or routing starts a fresh one-second sample. Backlog is the part of unfinished work waiting beyond the next database service slot. Some requests are still traveling.</p>
      <p>Open /summer uses the same routing rule. Buttons on each database let you choose one directly. Their counts include both kinds of clicks. Neither advances the copy clock or affects the traffic sample.</p>
      <p>Save time combines the simulated primary request with any wait for the copy. The copy delay includes delivery and application. Replay speed only changes the animation.</p>
    </details>
    <details><summary>Why can a successful read be wrong?</summary>
      <p>The primary saves a change before its copy receives it. This gap is called <b>replication lag</b>. A successful redirect can still use the previous destination. For a visitor who just edited a link, reading the primary avoids that surprise here.</p>
      <p>Sharing reads uses a second database. Every change still goes through the primary. Instant copying is an idealized comparison. Real systems spend time and bandwidth keeping copies current.</p>
    </details>
    <nav><Link href="/experiments/indexing">← Database indexing</Link><Link href="/experiments/sharding">Sharding →</Link></nav>
  </main>;
}
