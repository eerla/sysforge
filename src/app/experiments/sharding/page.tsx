"use client";

import Link from "next/link";
import {useMemo,useState} from "react";
import {Database,Globe,RotateCcw,Split} from "lucide-react";
import {RequestReplay,useRequestReplay} from "@/components/simulator/RequestReplay";
import {links,limit,route,trace,sample,explain,type Layout,type Work,type Frame} from "@/simulation/sharding";
import s from "./page.module.css";

const one=[["visitor","router"],["router","A"]] as const;
const two=[...one,["router","B"]] as const;
const layouts=[["single","One database"],["owner","Split by owner"],["code","Split by short code"]] as const;
const fmt=(n:number)=>n.toLocaleString("en-US");

export default function Sharding(){
  const [layout,choose]=useState<Layout>("single");
  const [work,load]=useState<Work>("reads");
  const [rows,save]=useState(links);
  const [key,select]=useState("summer");
  const [frames,setFrames]=useState<Frame[]>([]);
  const player=useRequestReplay(frames,1100);
  const {current,busy}=player;
  const visible=current?.rows??rows;
  const row=visible.find(r=>r.key===key)!;
  const split=layout!=="single";
  const home=route(row,layout);
  const baseline=useMemo(()=>sample("single",work),[work]);
  const run=useMemo(()=>layout==="single"?baseline:sample(layout,work),[layout,work,baseline]);
  const verb=work==="writes"?"writes":"reads";
  function send(edit:boolean){
    const steps=trace(rows,layout,row,edit);
    save(steps[steps.length-1].rows);
    setFrames(steps);
    player.start();
  }
  function pick(code:string){
    select(code);
    setFrames([]);
  }
  function change(next:Layout){
    choose(next);
    setFrames([]);
  }
  function insight(){
    if(!split)return "One database holds all 100 links. Requests are piling up. Try splitting the links by owner.";
    if(work==="hot")return "A hot link! 1,280 reads go to /summer alone. Only "+route(links[0],layout)+" owns it, so spare capacity on the other shard cannot help.";
    if(layout==="owner")return "Maya owns 80 links. They all land on A, so A is overloaded while B has room. Try splitting by short code.";
    return "Each shard owns 50 links and handles 800 "+verb+" per second. What if everyone opens the same link? Try the popular /summer workload.";
  }

  return <main className={s.page}>
    <Link href="/roadmap#concept-10">← Roadmap</Link> <small> / Data &amp; storage · 10</small>
    <h1>Sharding</h1>
    <p>Replicas copied every link. What if we divide the links between two writable databases? Each part is a <b>shard</b>.</p>
    <section>
      <div className={s.row}>
        {layouts.map(([id,label])=><button key={id} disabled={busy} aria-pressed={layout===id} onClick={()=>change(id)}>{label}</button>)}
        <button className={s.reset} onClick={()=>{change("single");load("reads");save(links);pick("summer");}}><RotateCcw size={14}/> Reset</button>
      </div>
      <div className={s.row}>
        <label>Traffic <select value={work} disabled={busy} onChange={e=>{load(e.target.value as Work);setFrames([]);}}>
          <option value="reads">Even reads</option><option value="writes">Even writes</option>
          <option value="hot">Popular /summer · 80% of reads</option>
        </select></label>
        <span>1,600 {verb} in 1s</span>
        <span>Replies <b>{split&&fmt(baseline.replies)+" → "}{fmt(run.replies)}</b></span>
        <span>Backlog <b>{split&&fmt(baseline.backlog)+" → "}{fmt(run.backlog)}</b></span>
      </div>
      <div className={s.note} role="status">{current?.label??insight()}</div>
      <RequestReplay motion={player} edges={split?two:one} className={s.scene}>
        <div data-node="visitor" data-active={current?.node==="visitor"} className={s.visitor}>
          <Globe size={16}/>
          <select aria-label="Choose a link" value={key} disabled={busy} onChange={e=>pick(e.target.value)}>
            {visible.map(r=><option key={r.key} value={r.key}>/{r.key}</option>)}
          </select>
          <button className={s.main} disabled={busy} onClick={()=>send(false)}>Open /{key}</button>
          <button disabled={busy} onClick={()=>send(true)}>Edit destination</button>
        </div>
        <div className={s.router} data-node="router" data-active={current?.node==="router"}>
          <Split size={15}/> Router · {layout==="single"?"One destination":layout==="owner"?"Owner ID":"Short code"}
        </div>
        {run.shards.map(shard=>{
          const owns=home===shard.id;
          return <article key={shard.id} data-node={shard.id} data-active={current?.node===shard.id}>
            <h2><Database size={16}/>{split?"Shard ":"Database "}{shard.id} <small>{shard.records.length} links</small></h2>
            <div className={s.dots} aria-hidden="true">
              {shard.records.map(r=><i key={r.key} data-selected={r.key===key} data-owner={r.owner}/>)}
            </div>
            <div className={s.record}>{owns?<b>/{key} → {row.value}</b>:"Stored on "+home}</div>
            <div className={s.stats}><span>{fmt(shard.arrivals)} {verb}</span><span>{shard.busy}% busy</span></div>
            <div className={s.bar}><i style={{width:shard.busy+"%"}} data-over={shard.backlog>0}/></div>
            <div className={s.stats}><span>{fmt(shard.successes)} replies</span><strong data-over={shard.backlog>0}>{fmt(shard.backlog)} queued</strong></div>
          </article>;
        })}
      </RequestReplay>
      {current&&<div className={s.row}>{player.controls}</div>}
      <div className={s.legend}><span>● Maya · 80 links</span><span>● Leo · 20 links</span><span>● Selected link</span></div>
      <p>{explain(row,layout)} Each database can start {fmt(limit)} requests per second.</p>
      <small>{split?"Arrows compare one database with this split. ":""}Each traffic test starts fresh. Changing layouts keeps your edits.</small>
    </section>
    <details>
      <summary>Inspect all 100 links</summary>
      <div className={s.list}>
        {visible.map(r=><button key={r.key} disabled={busy} aria-pressed={r.key===key} onClick={()=>pick(r.key)}>
          <span>/{r.key}</span><span>{r.owner}</span><span>{r.value}</span><b>{route(r,layout)}</b>
        </button>)}
      </div>
    </details>
    <details><summary>How does the router choose a database?</summary>
      <p>The router uses a field called a <b>shard key</b>. Here an even number goes to A and an odd number to B. For owner routing, Maya is 2 and Leo is 3. Opening a public link this way requires knowing its owner first. This example supplies that lookup.</p>
      <p>For short codes, we add the numeric character codes, including any hyphen. This simple hash gives the same answer every time. Real systems use stronger distribution methods.</p>
      <p>Switching layouts compares snapshots instantly. Moving real records takes work. Each one-second test spreads the same set of requests evenly over time per database. Test writes save existing destinations. Your edits are separate. Queued requests are the backlog beyond the next service slot. Some unfinished requests are still traveling.</p>
    </details>
    <nav><Link href="/experiments/replication">← Replication</Link><Link href="/roadmap#concept-11">Preview · Sync vs async →</Link></nav>
  </main>;
}
