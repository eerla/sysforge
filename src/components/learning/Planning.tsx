"use client";

import {useState,useSyncExternalStore} from "react";
import {Calculator,GitCompareArrows,X} from "lucide-react";
import type {Challenge} from "@/simulation/types";
import {estimate,capacityOf,reachableApps,benchmark,cleanLayout,demandOf,type Layout} from "@/simulation/planning";
import {budgetLabel,units} from "@/simulation/costs";
import {components} from "@/simulation/components";
import s from "./planning.module.css";

const fmt=(n:number)=>n.toLocaleString("en-US",{maximumFractionDigits:2});
type Props={budget?:number;layout:Layout;challenge:Challenge;profile:number;running:boolean;apply:(rate:number)=>void};

function Estimate({layout,challenge,profile,apply,running}:Props){
  const apps=reachableApps(layout);
  const url=challenge.id==="url-shortener";
  const storage=!!challenge.storage;
  const [fields,edit]=useState([url?10000000:8640000,url?100:storage?9:0,url?1.5:2,apps[0]?capacityOf(apps[0]):components.app.defaults.capacity,75].map(String));
  const [guess,predict]=useState("");
  const [answer,show]=useState(false);
  const [notice,say]=useState("");
  const values=fields.map(Number);
  const result=fields.every(v=>v.trim())?estimate(values[0],values[1],values[2],values[3],values[4]):undefined;
  const capacity=apps.reduce((n,app)=>n+capacityOf(app),0);
  const rate=result?Math.ceil(result.demand):0;
  const changeable=!challenge.schedule && demandOf(layout).length===1 && rate<=20000 && !running;
  return <div className={s.estimator}>
    <div>
      <h3>How many app servers would you provision?</h3>
      <p>{url?"Plan for ten million new links per day and 100 opens per link.":storage?"Plan for new pastes and subsequent opens.":"Estimate how many requests your app tier can handle before downstream work."} Change any assumption to explore a different workload.</p>
      <div className={s.fields}>
        {[url?"New links / day":storage?"New pastes / day":"Primary requests / day",url?"Opens per link":storage?"Opens per paste":"Extra requests per primary","Peak multiplier","Requests / server / s","Target utilization (%)"].map((label,i)=>
          <label key={label}>{label}<input type="number" min={i===1?0:1} max={i===4?100:undefined} step="any" value={fields[i]} onChange={e=>{
            edit(fields.map((v,j)=>i===j?e.target.value:v));say("");
          }}/></label>)}
        <label>Your server estimate<input type="number" min="1" placeholder="Optional" value={guess} onChange={e=>predict(e.target.value)}/></label>
      </div>
      <button disabled={!result} onClick={()=>show(!answer)}>{answer?"Hide calculation":"Check estimate"}</button>
      {!result && <small>Enter positive values, a nonnegative request ratio, a peak of at least 1 and a target between 1% and 100%.</small>}
    </div>
    <div className={s.result}>
      <b>{apps.length} reachable app server{apps.length===1?"":"s"} · {fmt(capacity)} requests/s nominal</b>
      {result && answer?<><strong>{fmt(result.servers)} servers</strong>
        {Number(guess)>0 && <p>{Number(guess)===result.servers?"Your estimate matches.":fmt(Math.abs(Number(guess)-result.servers))+" servers "+(Number(guess)<result.servers?"below":"above")+" this estimate."}</p>}
        <p>{fmt(values[0])} ÷ 86,400 = {fmt(result.writes)} primary requests/s<br/>
        + {fmt(result.reads)} additional requests/s = {fmt(result.average)} average/s<br/>
        × {fmt(values[2])} peak = {fmt(result.demand)} requests/s</p>
        <p>Each server targets {fmt(values[3])} × {values[4]}% = {fmt(result.effective)}/s. Divide peak by this number and round up.</p>
        <p>{capacity*values[4]/100>=result.demand?"The connected apps have enough nominal capacity at this target.":"The connected apps fall short at this target."}</p>
        {!challenge.schedule && <button disabled={!changeable} onClick={()=>{apply(rate);say("Generator set to "+fmt(rate)+"/s. Choose Run to test it.")}}>Apply peak to generator</button>}
        <small>{notice|| (challenge.schedule?"Timed schedules keep their own demand. This is a planning exercise.":!changeable?"Pause and use one generator with a peak up to 20,000/s.":"Applies only the total peak. The selected workload keeps its own request mix.")}</small>
      </>:<p>Estimate first, then reveal the calculation. Daily volume divided by 86,400 gives the average per second.</p>}
      <small>Assumes even routing and equal request costs. Check downstream limits and outages separately. Workload · {challenge.workloads?.[profile-1]?.name??"Default"}</small>
    </div>
  </div>;
}

function describe(layout:Layout){
  return layout.nodes.map(n=>{
    const changes=Object.entries(n.config??{}).filter(([k,v])=>components[n.type].defaults[k as keyof NonNullable<typeof n.config>]!==v);
    return n.id+" ("+components[n.type].label+", "+fmt(capacityOf(n))+"/s"+changes.filter(([k])=>k!=="capacity").map(([k,v])=>", "+k+" "+v).join("")+(layout.offline.includes(n.id)?", offline":"")+")";
  }).join(" · ")+" | "+layout.edges.map(([a,b])=>a+" → "+b).join(", ");
}
type Report=ReturnType<typeof benchmark>;
function Compare({layout,challenge,profile,running,budget}:Props){
  const key="sysforge.baseline.v1."+challenge.id+"."+profile;
  const [base,set]=useState<Layout|undefined>(()=>{
    try{
      const raw=localStorage.getItem(key);
      if(!raw) return;
      const graph=cleanLayout(JSON.parse(raw));
      if(graph.nodes.every(n=>challenge.available.includes(n.type))) return graph;
    }catch{return}
  });
  const [error,warn]=useState("");
  const [results,report]=useState<{a:Report;b:Report;tested:string}>();
  const current=cleanLayout(layout);
  const signature=JSON.stringify(current);
  const rates=base?demandOf(base):[];
  function pin(){
    if(!demandOf(current).some(r=>r>0)) return warn("Add a traffic generator with positive capacity first.");
    set(current);report(undefined);warn("");
    try{localStorage.setItem(key,signature)}catch{warn("This baseline is available until you leave this mission.")}
  }
  function compare(){
    if(!base) return;
    try{
      warn("");
      const a=benchmark(challenge,profile,base,rates);
      const b=benchmark(challenge,profile,current,rates);
      report({a,b,tested:signature});
    }catch(e){warn(e instanceof Error?e.message:"Check the architecture and try again.")}
  }
  return <>
    <p>Save your first design, change the wiring or capacity, then compare. Both tests use empty stores, the baseline generator rates and the same {challenge.workloads?.[profile-1]?.name??"default"} workload. Your live simulation stays untouched.</p>
    <div className={s.actions}>
      <button disabled={running} onClick={pin}>{base?"Replace baseline":"Save baseline"}</button>
      <button disabled={running||!base} onClick={compare}>Compare designs</button>
      {running && <small>Pause traffic to compare.</small>}
      {!!base && <small>Baseline · {base.nodes.length} components · {rates.map(fmt).join(" + ")}/s before scheduling</small>}
    </div>
    {error && <p role="alert">{error}</p>}
    {base && <details><summary>Inspect both designs</summary><p>Baseline · {describe(base)}</p><p>Current · {describe(current)}</p></details>}
    {results && results.tested!==signature && <p>Design changed. Compare again to update the results.</p>}
    {results && results.tested===signature && <div className={s.report}>
      <div><b>{results.a.duration/1000} simulated seconds per design</b>
        {budget!==undefined&&challenge.costs&&<p>Budget {units(budget)} units · Baseline {budgetLabel(results.a.values["Cost (units)"]!,budget)} · Current {budgetLabel(results.b.values["Cost (units)"]!,budget)}</p>}
        <p>Change is current minus baseline. A dash means there were no observations.</p>
        <p>Throughput and p95 cover successful foreground requests. Queue acceptance and worker completion are counted separately. Pending work at cutoff is included in submissions.</p>
        {challenge.followups && <p>Each generator seeds once. The links discovered determine subsequent demand.</p>}
        {challenge.available.includes("limiter") && <p>Intentional limits are separate from service failures. Check the busiest second before choosing a winner.</p>}
        {challenge.available.includes("cache") && <p>Compare database work and cache hits alongside latency. More components introduce more failure points.</p>}
      </div>
      <div className={s.scroll}><table><thead><tr><th>Metric</th><th>Baseline</th><th>Current</th><th>Change</th></tr></thead>
        <tbody>{Object.entries(results.a.values).map(([label,a])=>{
          const b=results.b.values[label];
          const format=label==="Cost (units)"?units:fmt;
          return <tr key={label}><th>{label}</th><td>{a===null?"—":format(a)}</td><td>{b===null?"—":format(b)}</td>
            <td>{a===null||b===null?"—":(b>a?"+":"")+format(b-a)}</td></tr>;
        })}</tbody></table></div>
    </div>}
  </>;
}

const subscribe=()=>()=>{};
export function Planning(props:Props & {drawer?:"estimate"|"compare"|"closed"}){
  const [tab,open]=useState<"estimate"|"compare">();
  // The comparison baseline is browser-local. Mount it only after hydration.
  const hydrated=useSyncExternalStore(subscribe,()=>true,()=>false);
  if(props.drawer) return <section className={s.panel} aria-label="Design tools" hidden={props.drawer==="closed"}>
    <div className={s.sheet} hidden={props.drawer!=="estimate"}><Estimate {...props}/></div>
    <div className={s.sheet} hidden={props.drawer!=="compare"}>{hydrated && <Compare {...props}/>}</div>
  </section>;
  return <section className={s.panel} aria-label="Design tools">
    <div className={s.actions}>
      <button aria-expanded={tab==="estimate"} onClick={()=>open(tab==="estimate"?undefined:"estimate")}><Calculator size={15}/>Estimate capacity</button>
      <button aria-expanded={tab==="compare"} onClick={()=>open(tab==="compare"?undefined:"compare")}><GitCompareArrows size={15}/>Compare architecture</button>
      {tab&&<button aria-label="Close design tools" onClick={()=>open(undefined)}><X size={14}/></button>}
    </div>
    <div className={s.sheet} hidden={tab!=="estimate"}><Estimate {...props}/></div>
    {tab==="compare" && <div className={s.sheet}><Compare {...props}/></div>}
  </section>;
}
