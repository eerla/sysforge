"use client";

import {useEffect,useRef,useState} from "react";
import {briefs,startTest,type TestResult,type Lab} from "@/simulation/engineering";
import {units,provisionedUnits} from "@/simulation/costs";
import {components} from "@/simulation/components";
import type {Challenge} from "@/simulation/types";
import type {Adapter} from "@/simulation/workload";
import s from "./incident.module.css";

const percent=(fraction:number)=>(100*fraction).toFixed(3)+"%";
function score(r:TestResult){
  if("summary" in r)return r.summary;
  return percent(r.success)+" successful · p95 "+(r.p95===null?"—":r.p95+" ms");
}
export function useChallengeTest(design:Challenge,lab?:Lab,adapter?:Adapter){
  const [result,show]=useState<TestResult>();
  const [previous,remember]=useState<TestResult>();
  const [snapshot,save]=useState("");
  const timer=useRef<ReturnType<typeof setInterval>|undefined>(undefined);
  useEffect(()=>()=>clearInterval(timer.current),[]);
  const signature=lab?JSON.stringify([design.id,design.nodes,design.edges]):"";
  const busy=result&&!result.done;
  const count=design.nodes.filter(n=>n.type==="traffic").length;
  const blocked=count!==1?"Use one traffic generator. Start from scratch or choose Starter above for a sample layout.":undefined;
  const cost=provisionedUnits(design.nodes,components);
  function start(){
    if(!lab||busy||blocked)return;
    const step=startTest(lab,design,adapter);
    if(result?.done)remember(result);
    save(signature);
    show(step());
    timer.current=setInterval(()=>{
      const next=step();
      show(next);
      if(next.done)clearInterval(timer.current);
    },240);
  }
  const changed=snapshot!==signature;
  function stop(){
    clearInterval(timer.current);
    if(busy)show(undefined);
  }
  return {result,previous,changed,busy,start,stop,blocked,cost};
}

export function ChallengeReport({lab,test,inspect}:{lab:Lab;test:ReturnType<typeof useChallengeTest>;inspect:(id:string)=>void}){
  const {changed,blocked}=test;
  const result=changed?undefined:test.result;
  const previous=changed?test.result:test.previous;
  const brief=briefs[lab];
  const sec=(result?.stats.elapsedMs??0)/1000;
  const scale=result&&"samples" in result?Math.max(3000,...result.samples.map(v=>v.completed+v.failed)):1;
  const tip=result&&("tip" in result?result.tip:result.met?"All goals met. Can you do it for fewer units?":
    result.reliable&&result.fast?"Performance targets met.":result.queue?`Largest queue at ${result.node} · ${result.queue.toLocaleString("en-US")} waiting at peak.`:"Check the path from traffic through the app to storage.");
  return <section className={s.body} style={{paddingTop:10}} aria-label={brief.title}>
    {!result&&<p>{brief.story}</p>}
    {blocked&&<p>{blocked}</p>}
    {result&&<div className={s.line} role="status">
      <strong data-ok={result.done?result.met:undefined}>{result.done?result.met?"Challenge passed":"Try again":("samples" in result?(sec<=10?"Warm-up":sec<=20?"Viral spike":"Recovery"):"Testing")+" · "+sec+"/"+brief.seconds+" s"}</strong>
      <span>{score(result)}</span>
    </div>}
    <div className={s.line}>
      {result&&"samples" in result?<>
        <strong data-ok={result.done?result.reliable:undefined}>Success ≥ 99.9%</strong>
        <strong data-ok={result.done?result.fast:undefined}>95% of successes within 200 ms</strong>
      </>:<strong>{brief.goal}</strong>}
    </div>
    {result?.done&&<div className={s.line}>
      {result.node&&!result.met&&result.budget.within&&<button onClick={()=>inspect(result.node!)}>Inspect {result.node}</button>}
      <span>{tip} {!result.budget.within&&"Over budget. Check for idle components and excess capacity."}</span>
    </div>}
    {result?.done&&!result.met&&<details><summary>Need a hint?</summary>{brief.hint}</details>}
    {result&&"samples" in result&&<>
      <div className={s.chart} aria-label="Completed and failed requests per second">
        {Array.from({length:30},(_,i)=>{
          const sample=result.samples[i];
          return <div key={i} data-fault={i>=10&&i<20} title={sample&&`${i+1}s · ${sample.arrivals} in · ${sample.completed} completed · ${sample.failed} failed · ${sample.pending} pending`}>
            {sample&&<><i style={{height:100*sample.failed/scale+"%"}}/><i style={{height:100*sample.completed/scale+"%"}}/></>}
          </div>;
        })}
      </div>
      <div className={s.legend}><span>● Completed</span><span>Shaded spike · 10–20 s</span><span>● Failed</span>{result.failed} failed · {result.pending} pending at {sec}s</div>
    </>}
    {previous&&<p>Previous attempt · {score(previous)} · {units(previous.cost)} units</p>}
    <details><summary>How the test works</summary>
      <p>{brief.rules} Each attempt starts online with fresh data. Traffic and budget are fixed. Select a component to preview its cost.</p>
    </details>
  </section>;
}
