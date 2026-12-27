"use client";

import {useRef,useState} from "react";
import {multiplier,type Mix,type Pattern} from "@/simulation/workload";
import s from "./traffic.module.css";

const patterns={steady:"Steady",spike:"Sudden spike",growth:"Gradual growth"};
const fmt=(n:number)=>n.toLocaleString("en-US");
export function TrafficControls({mix,rates,keys,active,ms,pause,apply}:{
  mix:Mix;rates:number[];keys:string[];active:boolean;ms:number;pause:()=>void;
  apply:(mix:Mix,rate?:number)=>boolean;
}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [draft,set]=useState(mix);
  const [input,rate]=useState("");
  const [error,warn]=useState("");
  const total=rates.reduce((a,b)=>a+b,0);
  const base=input===""?total:Number(input)*rates.length;
  const missing=draft.hot&&!keys.includes(draft.hot);
  return <>
    <button onClick={()=>{
      pause();set(mix);warn("");rate(new Set(rates).size===1?String(rates[0]):"");
      dialog.current?.showModal();
    }}>{active?fmt(total*multiplier(mix.pattern,ms))+" req/s · Edit traffic":"Customize traffic"}</button>
    <dialog ref={dialog} className={s.dialog} aria-label="Customize traffic">
      <form onSubmit={e=>{
        e.preventDefault();
        if(apply(draft,input===""?undefined:Number(input)))dialog.current?.close();
        else warn("Check the traffic generator and try again.");
      }}>
        <h2>Customize traffic</h2>
        <label>Starting requests per second {rates.length>1&&"per generator"}
          <input type="number" min="1" max="20000" required={rates.length===1} placeholder="Keep individual rates"
            value={input} onChange={e=>rate(e.target.value)}/>
        </label>
        <label>Traffic pattern
          <select value={draft.pattern} onChange={e=>set({...draft,pattern:e.target.value as Pattern})}>
            {Object.entries(patterns).map(([id,name])=><option value={id} key={id}>{name}</option>)}
          </select>
        </label>
        <div className={s.chart} aria-hidden="true">{Array.from({length:10},(_,i)=>
          <i key={i} style={{height:multiplier(draft.pattern,i*1000)/3*100+"%"}}/>)}</div>
        <p>{fmt(base)} req/s {draft.pattern==="steady"?"throughout.":draft.pattern==="spike"?
          "→ "+fmt(base*3)+" from 2–4s, then back down. Repeats every 10s.":
          "→ "+fmt(base*3)+" over four seconds, then holds."}</p>
        <label>{draft.reads}% opens · {100-draft.reads}% new links
          <input type="range" min="0" max="100" value={draft.reads} onChange={e=>set({...draft,reads:Number(e.target.value)})}/>
        </label>
        <label>Which links get opened?
          <select disabled={!draft.reads} value={draft.hot} onChange={e=>set({...draft,hot:e.target.value})}>
            <option value="">Take turns evenly</option>
            {missing&&<option value={draft.hot}>/{draft.hot} unavailable · using even reads</option>}
            {keys.map(k=><option value={k} key={k}>80% to /{k}</option>)}
          </select>
        </label>
        <p>{keys.length<2?"Create two links in Requests to compare even and popular traffic. ":""}Empty databases start with writes. Each generator uses its reachable links.</p>
        <p>Apply restarts the pattern and keeps your records, queues and totals. Press Run to start.</p>
        {error&&<p role="alert">{error}</p>}
        <footer><button type="button" onClick={()=>dialog.current?.close()}>Cancel</button>
          <button type="submit" disabled={!rates.length}>Apply traffic</button></footer>
      </form>
    </dialog>
  </>;
}
