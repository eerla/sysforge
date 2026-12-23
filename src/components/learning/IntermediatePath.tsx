"use client";

import Link from "next/link";
import {useSyncExternalStore} from "react";
import {useHistory} from "./history";
import {ArrowRight,Check,UsersRound,Newspaper,FileText,Server,Search,type LucideIcon} from "lucide-react";
import {intermediatePathStatus,intermediateTotal} from "./intermediate";
import type {Course,Mission} from "./course";
import s from "./path.module.css";

const icons=[UsersRound,Newspaper,FileText,Server,Search];
const colors=["#8fc5ff","#ffc783","#fd9db4","#d2abff","#a3e4ff"];

function subscribeDraft(refresh:()=>void){
  window.addEventListener("storage",refresh);
  window.addEventListener("pageshow",refresh);
  return ()=>{window.removeEventListener("storage",refresh);window.removeEventListener("pageshow",refresh)};
}
function readDraft(id:string){
  try{return localStorage.getItem("sysforge.playground."+id+".draft")??""}catch{return ""}
}
function draftTitle(raw:string){
  try{
    if(!raw) return null;
    const draft=JSON.parse(raw);
    if(!draft.layout?.boxes?.length) return null;
    return draft.guided?"Resumed layout":"Sandbox";
  }catch{return null}
}
function ResumeDraft({id,name}:{id:string;name:string}){
  const title=draftTitle(useSyncExternalStore(subscribeDraft,()=>readDraft(id),()=>""));
  return title?<Link className={s.resume} href={"/playground/"+id}>
    Resume {name} draft · {title} <ArrowRight size={14}/>
  </Link>:null;
}

function BuiltCard(props:{id:string;name:string;course:Course;href:string;complete:boolean;goal:string;count:number;next:Mission;Icon:LucideIcon;label:string;records:Record<string,string[]>;accent:string}){
  const {id,name,course,href,complete,goal,count,next:mission,Icon,label,records,accent}=props;
  return (
    <div key={id} style={{display:"flex",flexDirection:"column"}}>
      <Link href={href} className={s.card} style={{flex:1,"--accent":accent} as React.CSSProperties}>
        <div className={s.line}><Icon size={23}/><small>{label}</small></div>
        <h3>{name}</h3><p>{goal}</p>
        <div className={s.ticks}>{course.missions.map((m:Mission)=><i key={m.id} data-done={records[id]?.includes(m.id)}/>)}</div>
        <div className={s.line}><span>{count} / {course.missions.length} missions</span>{complete?<Check size={16}/>:<ArrowRight size={16}/>}</div>
        <small>{complete?"Completed · Review":count?"Next · "+mission.title:"Start challenge"}</small>
      </Link><ResumeDraft id={id} name={name}/>
    </div>
  );
}

function PendingCard(props:{id:string;name:string;goal:string;Icon:LucideIcon;label:string;href:string;accent:string}){
  const {id,name,goal,Icon,label,href,accent}=props;
  return (
    <div style={{display:"flex",flexDirection:"column"}}>
      <Link href={href} className={s.card} style={{flex:1,"--accent":accent} as React.CSSProperties}>
        <div className={s.line}><Icon size={23}/><small>{label}</small></div>
        <h3>{name}</h3><p>{goal}</p>
        <div className={s.ticks}>{Array(4).fill(null).map((_,j)=><i key={j}/>)}</div>
        <div className={s.line}><span>0 / 4 missions</span><ArrowRight size={16}/></div>
        <small>Start challenge</small>
      </Link>
    </div>
  );
}

export function IntermediatePath(){
  const {records}=useHistory();
  const items=intermediatePathStatus(records);
  const count=items.reduce((sum,item)=>sum+item.count,0);
  const built=items.filter(p=>p.course);
  const pending=items.filter(p=>!p.course);
  return (
    <div className={s.home} id="intermediate">
      <div className={s.line}>
        <h2>Intermediate learning path</h2>
        <div className={s.progress}><progress aria-label="Completed missions" value={count} max={intermediateTotal}/>{count} / {intermediateTotal} missions</div>
      </div>
      <div className={s.cards}>
        {built.map((p,i)=><BuiltCard key={p.id} id={p.id} name={p.name} course={p.course!} href={p.href!} complete={p.complete} goal={p.goal} count={p.count} next={p.next!} Icon={icons[i]} label={`0${i+1} / 05`} records={records} accent={colors[i]}/>)}
        {pending.map((p,i)=><PendingCard key={p.id} id={p.id} name={p.name} goal={p.goal} Icon={icons[built.length+i]} label={`0${built.length+i+1} / 05`} href={p.href!} accent={colors[built.length+i]}/>)}
      </div>
      <div className={s.line}><span>Completion is saved in this browser. Each visit starts a fresh simulation.</span>
        <Link href="#curriculum">Browse all 14 tracks ↓</Link></div>
    </div>
  );
}
