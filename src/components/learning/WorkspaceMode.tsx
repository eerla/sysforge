import {useState,type ReactNode} from "react";
import {Boxes, Compass, Trophy} from "lucide-react";
import type {Course} from "./course";
import {missionGroups} from "./milestones";
import s from "./mode.module.css";

export type Mode = "guided" | "sandbox" | "challenge";

export function WorkspaceMode({mode,switchTo,course,mission,choose,completed,locked}:{
  locked?:boolean;mode:Mode;switchTo:(mode:Mode)=>void;course:Course;mission:number;choose:(i:number)=>void;completed:Set<string>
}){
  const options=({missions,start}:ReturnType<typeof missionGroups>[number])=>missions.map((m,j)=>
    <option key={m.id} value={start+j}>{completed.has(m.id)?"✓ ":""}Mission {start+j+1} · {m.title}</option>);
  const Icon=mode==="guided"?Compass:mode==="sandbox"?Boxes:Trophy;
  return <div className={s.mode} data-mode={mode}>
    <Icon size={18}/>
    <select aria-label="Workspace mode" value={mode} onChange={e=>switchTo(e.target.value as Mode)}>
      <option value="guided">Guided Build</option>
      <option value="sandbox">Sandbox</option>
      <option value="challenge">Challenge</option>
    </select>
    {mode==="guided"&&<select disabled={locked} aria-label="Mission" value={mission} onChange={e=>choose(Number(e.target.value))}>
      {missionGroups(course).map((group,i)=>course.milestones
        ? <optgroup key={group.start} label={`${i+1}. ${group.title}`}>{options(group)}</optgroup>
        : options(group))}
    </select>}
  </div>;
}

export function MilestonePath({course,mission,completed}:{
  course:Course;mission:number;completed:Set<string>
}){
  const groups=missionGroups(course);
  return <div className={s.path}>
    <ol aria-label="Guided Build milestones">
      {groups.map(({title,start,missions},i)=>{
        const active=mission>=start && mission<start+missions.length;
        const count=missions.filter(m=>completed.has(m.id)).length;
        return <li key={start} aria-current={active?"step":undefined} data-done={count===missions.length}>
          <span>{count===missions.length?"✓":i+1}</span>
          <b>{title}</b>
          <small>{count}/{missions.length}</small>
        </li>;
      })}
    </ol>
    <div><Trophy size={14} aria-hidden/> Final challenge · {course.finalChallenge}</div>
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
