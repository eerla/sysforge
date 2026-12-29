import {useState,type ReactNode} from "react";
import {Boxes, Compass, Trophy} from "lucide-react";
import type {Course} from "./course";
import s from "./mode.module.css";

export type Mode = "guided" | "sandbox" | "challenge";

export function WorkspaceMode({mode,switchTo,course,mission,choose,completed,locked}:{
  locked?:boolean;mode:Mode;switchTo:(mode:Mode)=>void;course:Course;mission:number;choose:(i:number)=>void;completed:Set<string>
}){
  const Icon=mode==="guided"?Compass:mode==="sandbox"?Boxes:Trophy;
  return <div className={s.mode} data-mode={mode}>
    <Icon size={18}/>
    <select aria-label="Workspace mode" value={mode} onChange={e=>switchTo(e.target.value as Mode)}>
      <option value="guided">Guided Build</option>
      <option value="sandbox">Sandbox</option>
      <option value="challenge">Challenge</option>
    </select>
    {mode==="guided"&&<select disabled={locked} aria-label="Mission" value={mission} onChange={e=>choose(Number(e.target.value))}>
      {course.missions.map((m,i)=><option key={m.id} value={i}>{completed.has(m.id)?"✓ ":""}{i+1}. {m.title}</option>)}
    </select>}
  </div>;
}

export function Repair({id,capacity,running,apply,pause,preview}:{
  preview?:(rate:number)=>ReactNode;
  id:string;capacity:number;running:boolean;apply:(n:number)=>void;pause:()=>void
}){
  const [rate,setRate]=useState(String(capacity));
  return <form className={s.repair} onSubmit={event=>{
    event.preventDefault();
    if(running)pause();else apply(Number(rate));
  }}>
    <label>{id} capacity / second
      <input type="number" min={1} required disabled={running} value={rate} onChange={e=>setRate(e.target.value)}/>
    </label>
    <button type="submit">{running?"Pause":"Apply and run"}</button>
    {preview?.(Number(rate))}
  </form>;
}
