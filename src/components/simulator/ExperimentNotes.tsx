"use client";

import { useState } from "react";
import { BookOpen, ArrowUpRight } from "lucide-react";
import s from "./notes.module.css";

export type Experiment={
  id:string; title:string; predict:string; steps:string[]; watch:string; explanation:string;
};

function Worksheet({experiment:e,storage}:{experiment:Experiment;storage:string}){
  // Mounted only when the learner opens the guide in the browser.
  const [notes,setNotes]=useState(()=>{
    try{return localStorage.getItem(storage)??""}catch{return ""}
  });
  const [status,setStatus]=useState("");
  return <div className={s.sheet}>
    <section>
      <strong>Predict</strong>
      <p>{e.predict}</p>
      <ol>{e.steps.map(step=><li key={step}>{step}</li>)}</ol>
    </section>
    <section>
      <strong>What to watch</strong>
      <p>{e.watch}</p>
      <label>My prediction and observations
        <textarea rows={3} maxLength={3000} value={notes} placeholder="I expect… I saw… Next I would change…"
          onChange={event=>{
            const value=event.target.value;
            setNotes(value);
            try{
              if(value) localStorage.setItem(storage,value);
              else localStorage.removeItem(storage);
              setStatus(value?"Saved on this device":"Note cleared");
            }catch{setStatus("Storage unavailable. Copy your note before leaving.")}
          }}/>
      </label>
      <small>{status||"Private to this browser. Notes save automatically for each experiment."}</small>
      <details><summary>Reveal the explanation</summary><p>{e.explanation}</p></details>
    </section>
  </div>;
}

export function ExperimentNotes({id,experiments,siblings,scenarioIndex,scenarioNumber}:{
  scenarioIndex?:number;scenarioNumber?:number;
  id:string;experiments:Experiment[];siblings:{href:string;label:string}[];
}){
  const [open,toggle]=useState(false);
  const [selection,select]=useState(0);
  const index=scenarioIndex??selection;
  const experiment=experiments[index];
  return <section className={s.guide}>
    <div className={s.bar}>
      <button aria-expanded={open} aria-controls="experiment-notes" onClick={()=>toggle(!open)}>
        <BookOpen size={16}/>{open?"Close guide":"Experiment guide"}
      </button>
      <small>{open?"Try a prediction before opening the explanation.":"New here? Pick an experiment or explore freely."}</small>
      {siblings.map(link=><a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">{link.label} <ArrowUpRight size={14}/><span className={s.sr}> (opens in new tab)</span></a>)}
    </div>
    <div hidden={!open} id="experiment-notes">
      {open && <>
        {scenarioIndex!==undefined?<h3>{scenarioNumber??index+1}. {experiment.title}</h3>:<select value={index} aria-label="Experiment" onChange={event=>select(Number(event.target.value))}>
          {experiments.map((item,i)=><option key={item.id} value={i}>{scenarioNumber?"Exercise ":""}{i+1}. {item.title}</option>)}
        </select>}
        <small>Starter replaces the current run. Save your layout first if you want to reuse it.</small>
        <Worksheet key={id+":"+experiment.id} experiment={experiment} storage={`sysforge.notes.${id}.${experiment.id}`}/>
      </>}
    </div>
  </section>;
}
