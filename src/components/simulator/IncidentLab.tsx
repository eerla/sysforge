"use client";

import { useEffect, useRef, useState } from "react";
import { createSimulation } from "@/simulation/engine";
import {budgetLabel,units} from "@/simulation/costs";
import { components } from "@/simulation/components";
import { incidents, provisionedUnits, startIncident, trialNodes, type Report, type Incident } from "@/simulation/incidents";
import type { Challenge } from "@/simulation/types";
import s from "./incident.module.css";

const fmt=(n:number)=>n.toLocaleString("en-US",{maximumFractionDigits:2});
const pct=(n:number)=>(100*n).toFixed(3)+"%";
const phases=[["Baseline",0,10],["Incident",10,15],["Recovery",15,30]] as const;
function summary(r:Report){
  return `${r.target} · ${pct(r.fraction)} successful · p95 ${r.current.p95Ms===null?"—":r.current.p95Ms+" ms"} · ${units(r.cost)} units${r.budget?" · Budget "+units(r.budget.limit)+" · "+budgetLabel(r.cost,r.budget.limit):""}`;
}

function Evidence({r}:{r:Report}){
  const {current:m,samples,goals}=r;
  const peak=Math.max(1,...samples.map(v=>v.successes+v.failures));
  const phase=samples.length<=10?"Baseline":samples.length<=15?"Incident":"Recovery";
  const outcome=!m.arrivals?"No traffic":!r.exercised?"Target idle":r.met?"Targets met":r.performanceMet?"Performance met · Over budget":"Targets missed";
  const reasons=Object.entries(m.reasons).sort((a,b)=>b[1]-a[1]);
  return <>
    <div className={s.line}>
      <strong data-ok={r.done?r.met&&r.exercised:undefined}>{r.done?outcome:phase} · {samples.length} / 30 s</strong>
      <span>{summary(r)}</span>
    </div>
    <div className={s.chart} aria-label="Outcomes per simulated second">
      {Array.from({length:30},(_,i)=>{
        const v=samples[i];
        return <div key={i} data-fault={i>=10&&i<15} title={v?`${i+1}s · ${v.successes-v.slow} on time · ${v.slow} slow · ${v.failures} failed · ${v.pending} pending`:undefined}>
          {v && <><i style={{height:100*v.failures/peak+"%"}}/><i style={{height:100*v.slow/peak+"%"}}/>
            <i style={{height:100*(v.successes-v.slow)/peak+"%"}}/></>}
        </div>;
      })}
    </div>
    <div className={s.legend}><span>● On time</span><span>● Slow success (&gt; {goals.p95Ms} ms)</span><span>● Failed</span> Per second · shaded interval 10–15 s</div>
    <div className={s.scroll}><table>
      <thead><tr><th>Window</th><th>Success/s</th><th>Slow</th><th>Failed</th><th>Pending at end</th><th>{r.kind==="cache"?"Cache misses":"Target queue at end"}</th></tr></thead>
      <tbody>{phases.map(([name,start,end])=>{
        const rows=samples.slice(start,end);
        const last=rows.at(-1);
        const total=(field:"successes"|"slow"|"failures"|"misses")=>rows.reduce((sum,v)=>sum+v[field],0);
        return <tr key={name}><th>{name} · {start}–{end}s</th>
          {last?<><td>{fmt(total("successes")/rows.length)}</td><td>{fmt(total("slow"))}</td>
            <td>{fmt(total("failures"))}</td><td>{fmt(last.pending)}</td><td>{fmt(r.kind==="cache"?total("misses"):last.queue)}</td></>:<td colSpan={5}>—</td>}
        </tr>;
      })}</tbody>
    </table></div>
    <p>{fmt(m.arrivals)} arrivals · {fmt(m.successes)} successful · {fmt(m.failures)} failed · {fmt(m.pending)} pending.
      {reasons.length>0 && " Failures by cause — "+reasons.map(([reason,n])=>reason+" × "+fmt(n)).join(", ")}
    </p>
    {r.done && <p role="status">{!r.exercised?"No requests reached this target during baseline. Check traffic, capacity and wiring.":
      <>{r.fraction<goals.successFraction && `Failures and unfinished work put success below ${pct(goals.successFraction)}. `}
        {m.p95Ms!==null && m.p95Ms>goals.p95Ms && "The slowest 5% exceeded the latency goal. "}
        {r.kind==="database" ? `${r.target} dropped from ${r.capacity} to ${r.reduced} operations/s. Peak queue across the run was ${fmt(m.metrics[r.target].peakQueue)}. `:
        r.kind==="cache"?"The cache restarted empty. Misses after recovery require database reads. ":"Only requests routed to a healthy server can succeed during the outage. "}
        {r.budget&&!r.budget.within&&"Over budget. Check idle components or reduce excess capacity, then retest. "}
        {r.met?"Can you meet the goals with fewer units?":!r.performanceMet&&incidents[r.kind].hint}</>}
    </p>}
  </>;
}

export function IncidentLab({challenge,live,profile,running,budget}:{
  budget?:number;
  challenge:Challenge; live:ReturnType<typeof createSimulation>; profile:number; running:boolean;
}){
  const [kind,choose]=useState<Incident>("app");
  const [selected,pick]=useState("");
  const [report,show]=useState<Report>();
  const [previous,compare]=useState<Report>();
  const timer=useRef<ReturnType<typeof setInterval>|undefined>(undefined);
  useEffect(()=>()=>clearInterval(timer.current),[]);
  const busy=!!report&&!report.done;
  const options=challenge.nodes.filter(n=>n.type===kind);
  const target=options.find(n=>n.id===selected)?.id??options[0]?.id;
  const load=challenge.workloads?.[profile-1]?.name??"Default load";
  const canRun=target && challenge.nodes.some(n=>n.type==="traffic" && (n.config?.capacity??components.traffic.defaults.capacity)>0);
  function start(){
    const step=startIncident(createSimulation,{...challenge,nodes:trialNodes(challenge.nodes,live)},components,profile,target,budget);
    if(report?.done) compare(report);
    show(step());
    timer.current=setInterval(()=>{
      const next=step();
      if(next.done) clearInterval(timer.current);
      show(next);
    },200);
  }
  return <details className={s.lab}>
    <summary>Resilience test <span>30 simulated seconds · isolated run</span></summary>
    <div className={s.body}>
      <div className={s.line}>
        <select aria-label="Incident" disabled={busy} value={kind} onChange={e=>{choose(e.target.value as Incident);pick("")}}>
          {Object.entries(incidents).map(([id,d])=><option key={id} value={id}>{d.name}</option>)}
        </select>
        <select aria-label="Incident target" disabled={busy||!target} value={target??""} onChange={e=>pick(e.target.value)}>
          {!target && <option value="">No target</option>}
          {options.map(n=><option key={n.id}>{n.id}</option>)}
        </select>
        <span>{load} · {units(provisionedUnits(challenge.nodes,components))} units</span>
        {busy?<button onClick={()=>{clearInterval(timer.current);show(previous);compare(undefined)}}>Stop test</button>:
          <button disabled={!canRun||running} onClick={start}>Run test</button>}
      </div>
      <p>{running?"Pause live traffic to start a test. ":!target?`Add a ${components[kind].label.toLowerCase()} to test it. `:!canRun?"Add a traffic generator with positive capacity. ":""}
        At 10 s · {incidents[kind].effect} Restored at 15 s.</p>
      <p>Goal · {pct(challenge.goals.successFraction)} successful by 30 s · p95 ≤ {challenge.goals.p95Ms} ms. Pending requests count against success. {budget!==undefined&&"Stay within "+units(budget)+" units. The test uses the budget at launch."}</p>
      <details><summary>Test inputs and cost assumptions</summary>
        <p>Each test copies the current wiring, settings, sample links and your links at launch. All nodes start online with empty queues and cold caches. Generated data starts fresh. The canvas stays independent.</p>
        <p>Each provisioned component costs one illustrative unit at its default capacity or below. Above that, units scale with capacity. Traffic generators are free. Offline and idle resources still count. Memory and storage size are excluded.</p>
        <p>{challenge.available.map(kind=>components[kind]).filter(c=>c.category!=="Workload").map(c=>c.label+" "+fmt(c.defaults.capacity)+"/s").join(" · ")}</p>
      </details>
      {report && <><b>{incidents[report.kind].name} · {report.workload}</b><Evidence r={report}/></>}
      {previous && <p>Previous test · {incidents[previous.kind].name} · {previous.workload} · {summary(previous)}</p>}
    </div>
  </details>;
}
