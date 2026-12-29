"use client";

import { useState, useSyncExternalStore } from "react";
import { TrafficBench } from "./TrafficBench";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Database, Layers, Monitor, RotateCcw, Server, Activity } from "lucide-react";
import { saveLabProgress } from "@/lib/progress";
import { simulate } from "@/lib/shortLinks";
import s from "./short.module.css";

const chapters = ["First link", "Traffic spike", "Scaling", "Freshness", "Recovery", "New workload"];
const key = "sysforge.short.v2";
const initial = { traffic: 5000, hot: 0, useCache: true, limit: 5000, step: 0, extra: false, bigger: false, guess: "", feedback: "" };
const subscribe = () => () => {};
function resume() {
  try { return localStorage.getItem(key) || ""; } catch { return ""; }
}
function restore(raw: string) {
  try {
    const data = JSON.parse(raw);
    if (Number.isInteger(data.step) && data.step >= 0 && data.step <= 14) return { ...initial, ...data } as typeof initial;
  } catch { /* No saved run */ }
  return initial;
}
const fmt = (n: number) => n.toLocaleString("en-US");

export function UrlShortenerLab() {
  const [live, setLive] = useState(true);
  const saved = useSyncExternalStore(subscribe, resume, () => "");
  const [run, setRun] = useState<typeof initial | null>(null);
  const state = run ?? restore(saved);
  const { step, extra, bigger, feedback, guess } = state;
  const { traffic, hot, useCache, limit } = state;
  function go(next: number, message = "", patch: Partial<typeof initial> = {}) {
    const updated = { ...state, step: next, feedback: message, ...patch };
    setRun(updated);
    try { localStorage.setItem(key, JSON.stringify(updated)); } catch { /* Session only */ }
    if (next === 14 && step !== 14) { saveLabProgress("url-shortener", { challengeSolved: true }); }
  }
  function reset() {
    go(0, "", initial);

  }
  const chapter = [0,0,0,1,1,2,2,2,3,3,3,4,4,5,5][step];
  const sandbox = step === 14;
  const cache = sandbox ? useCache : step >= 7;
  const clicks = sandbox ? traffic : step < 2 || step === 8 ? 0 : step < 4 || (step >= 8 && step <= 10) ? 1 : 5000;
  const repeated = clicks === 0 ? 0 : sandbox ? Math.round(traffic * hot / 100) : step === 13 ? 0 : clicks === 1 ? 1 : 4750;
  const capacity = sandbox ? limit : bigger ? 5000 : 1000;
  const cold = step === 11;
  const m = simulate(clicks, repeated, cache && !cold && step !== 10, capacity, step === 12);
  const stale = step === 8 || step === 9;
  const updated = step >= 8;
  const second = extra && step < 7;
  const button = (label: string, action: () => void, secondary = false) =>
    <button className={secondary ? s.option : s.primary} onClick={action}>{label}<ArrowRight size={16}/></button>;
  const next = (label: string) => button(label, () => go(step+1), [4,9,11,13].includes(step));
  const lessons = [
    ["Make your first link", "You built a link shortener for a concert venue. Give the summer show a short address that fits on a poster.",
      next("Create short link")],
    ["Where did the link go?", "The app picked a spare code, gig7, and saved it beside the long address. Saving a record is called a write. Now try the link as a fan.",
      next("Open sf.test/gig7")],
    ["Follow one click", "The app looked up gig7 in the database. That’s a read. It sent back a redirect, a reply telling the browser which page to open.",
      next("Share the poster")],
    ["The band shares your poster", "Expect 5,000 clicks in one second. The app handles 6,000 per second. The database handles 1,000 reads. Which part will fall behind first?",
      <>{button("The app", () => go(4,"",{guess:"app"}),true)}{button("The database", () => go(4,"",{guess:"database"}),true)}</>],
    ["4,000 fans are waiting", (guess === "database" ? "You spotted the bottleneck. " : "The app kept up. ") + "Each click needs one lookup. The database finished only 1,000 in the first second. Which change would you try?",
      <>{button("Add an app server", () => go(5,"",{extra:true}),true)}
      {button("Upgrade the database", () => go(5,"",{bigger:true}),true)}
      {next("Inspect click history")}</>],
    [bigger ? "It works, at a price" : "Two servers, same queue", bigger ? "A larger database serves the entire burst, with no spare capacity. You pay for that capacity even on quiet days. Can we reduce the work instead?" : "Each app now handles half the traffic. Both still send their reads to the same database. You pay for another server and 4,000 fans still wait.",
      next("Inspect click history")],
    ["One link gets 95% of clicks", "4,750 fans requested gig7. The other 250 opened different links. A cache keeps a quick copy of a result. Try saving gig7 in memory and replaying the burst on the original hardware.",
      next("Cache gig7 and replay")],
    ["Only 250 database reads", "The cache answered 4,750 clicks. Each remaining click missed the cache and needed a database read. You saved 95% of the reads, but now two places hold the address.",
      next("Move the show to a new venue")],
    ["The address changed", "The venue updated the database. The cache still holds the old page. Where will the next fan land?",
      <>{button("The old venue", () => go(9,"Correct. The cache answered first."),true)}
      {button("The new venue", () => go(9,"The app found a copy and never checked the database."),true)}</>],
    ["A fan gets the wrong address", "A stale copy can be fast and wrong. The doors open now. How will you make the next lookup use the new address?",
      <>{button("Wait for a 5-minute expiry", () => go(9,"An expiry limits how long the copy survives. Fans can still get the wrong address for five minutes."),true)}
      {next("Delete the cached copy and retry")}</>],
    ["The new address works", "Deleting an outdated copy is called invalidation. The next click missed, read the updated address and saved a fresh copy. In this model we delete after every edit.",
      next("Restart the cache during a rush")],
    ["Everyone misses at once", "The empty cache gets 4,750 requests for gig7 before the first lookup finishes. They all reach the database. This rush of duplicate work is a cache stampede.",
      <>{button("Keep copies for longer", () => go(11,"A longer lifetime won’t restore a copy lost on restart. Can fans share the first lookup?"),true)}
      {next("Share one lookup per link")}</>],
    ["One lookup, 4,750 answers", "The first gig7 request reads the database. The other 4,749 wait for that same result. Add 250 unique links and you get 251 reads. This is called request coalescing.",
      next("Try a different workload")],
    ["Would you keep the cache?", "A ticketing company sends 5,000 different one-use links each second. Every click needs a fresh lookup. What would keep up with the load?",
      <>{button("Make the cache larger", () => go(13,"Every code is used once. Even unlimited memory gives you zero repeat visits."),true)}
      {button("Share simultaneous lookups", () => go(13,"No two fans request the same code. There’s nothing to share."),true)}
      {next("Increase database read capacity")}</>],
    ["You designed for the workload", "For unique links, a database rated at 5,000 reads per second just meets demand. In production leave room for spikes. Explore when a cache earns its keep.",
      null]
  ] as const;
  const [title, body, actions] = lessons[step];

  const trace = [
    "Ready for your first request", "Write  →  gig7 saved in the database",
    "Read gig7  →  redirect  →  Summer Hall", "One click needs one database read",
    "5,000 lookups  →  1,000 finished  →  4,000 waiting",
    bigger ? "5,000 finished  ·  0 spare reads" : "2 × 2,500 clicks  →  one shared database",
    "gig7  ×  4,750     ·     250 other codes  ×  1",
    "4,750 cache hits  ·  250 misses", "Write  →  River Stage saved in the database",
    "Cache hit  →  Summer Hall  ·  wrong venue", "Cache miss  →  database  →  River Stage",
    "Empty cache  →  5,000 simultaneous reads", "4,749 shared replies  ·  251 database reads",
    "5,000 codes  ·  0 repeat clicks", fmt(m.hits)+" cache hits  ·  "+fmt(m.reads)+" database reads"
  ][step];
  const node = (Icon: typeof Server, name: string, detail: string, warn=false) =>
    <div className={s.node} data-warn={warn}><Icon size={25}/><b>{name}</b><small>{detail}</small></div>;
  const line = (active: boolean) => <span className={s.line} data-active={active}/>;
  if (live) return <TrafficBench guide={() => setLive(false)} />;
  return <div className={s.page}>
    <header><Link href="/roadmap"><ArrowLeft size={15}/> Roadmap</Link><button onClick={() => setLive(true)}>Live workspace</button><button onClick={reset}><RotateCcw size={14}/> Start over</button></header>
    <h1>Design a URL shortener</h1>
    <ol>{chapters.map((name,i) => <li key={name} aria-current={chapter===i?"step":undefined} data-done={chapter>i || sandbox}>0{i+1} {name}</li>)}</ol>
    <div className={s.grid}>
      <section className={s.lesson} aria-live="polite">
        <div className={s.tag}>{sandbox ? "✓ Complete · Sandbox" : "Chapter 0"+(chapter+1)+" / 06"}</div>
        <h2>{title}</h2><p>{body}</p>
        {feedback && <aside>{feedback}</aside>}
        {actions}
        {sandbox && <>
          <label>Clicks per second · {fmt(traffic)}<input type="range" min="500" max="6000" step="500" value={traffic} onChange={e=>go(step, "", {traffic: +e.target.value})}/></label>
          <label>Popular link share · {hot}%<input type="range" min="0" max="100" step="5" value={hot} onChange={e=>go(step, "", {hot: +e.target.value})}/></label>
          <label>Database reads per second · {fmt(limit)}<input type="range" min="500" max="6000" step="500" value={limit} onChange={e=>go(step, "", {limit: +e.target.value})}/></label>
          <label><input type="checkbox" checked={useCache} onChange={e=>go(step, "", {useCache: e.target.checked})}/> Cache the popular link</label>
        </>}
      </section>
      <section className={s.board}>
        <div className={s.bar}><Activity size={17}/> Request path <small>{m.waiting ? "Overloaded" : stale ? "Out of sync" : "Simulation"}</small></div>
        <div className={s.scene} key={step}>
          {node(Monitor, clicks>1?"Fans":"Browser",clicks ? fmt(clicks)+" clicks" : "Venue team")}
          {line(step>0)}
          {node(Server,second?"2 app servers":"App server",chapter===0?"Short links":second?"12k clicks/s":"6k clicks/s")}
          {line(step>0 && step!==8)}
          {cache && <>{node(Layers,"Cache",cold?"Empty":stale?"Summer Hall":step===7?"Summer Hall":sandbox?fmt(m.hits)+" hits":"River Stage",stale||cold)}{line(m.reads>0)}</>}
          {node(Database,"Database",step===0?"No links":step<3?"1 link":fmt(capacity)+" reads/s",m.waiting>0)}
        </div>
        <div className={s.trace} aria-live="polite">{trace}</div>
        {step<=3 || (step>=8 && step<=10) ? <div className={s.data}>
          <small>Destination</small><b>tickets.example/{updated?"river-stage":"summer-hall"}</b>
          <small>Short link</small><b>{step?"sf.test/gig7":"—"}</b>
          {stale && <><small>Cached copy</small><b>tickets.example/summer-hall</b></>}
        </div> : <div className={s.stats}>
          <small>First second · database demand</small>
          <div className={s.track}><div data-full={m.waiting>0} style={{width:Math.min(100,m.reads/capacity*100)+"%"}}/></div>
          <div className={s.numbers}>{[["Reads needed",m.reads],["Fans served",m.served],["Still waiting",m.waiting]].map(([label,n])=><div key={label}><strong>{fmt(Number(n))}</strong><small>{label}</small></div>)}</div>
        </div>}
        <details><summary>How the simulation works</summary>
          Each replay starts a fresh one-second burst. The app can handle 6,000 clicks per second. One database read serves one click unless fans share a lookup. Overflow waits. We ignore network delays and assume the cache can serve every hit. Only gig7 is cached. The restart sends all requests at once. Addresses are fictional.
        </details>
      </section>
    </div>
  </div>;
}


