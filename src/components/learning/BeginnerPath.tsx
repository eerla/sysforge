"use client";

import Link from "next/link";
import {useState,useSyncExternalStore} from "react";
import {draftKey} from "./resume";
import {ArrowRight,Check,Link2,FileText,Gauge,Bell,Globe2,UsersRound,Server,Database} from "lucide-react";
import {path,pathStatus,total} from "./path";
import {useHistory} from "./history";
import s from "./path.module.css";

const icons=[Link2,FileText,Gauge,Bell,Globe2];
const colors=["#73e6c8","#8fc5ff","#d2abff","#ffc783","#fd9db4"];
function Preview(){
  const [rate,set]=useState(1200);
  const waiting=Math.max(0,rate-1000);
  return <section className={s.preview} aria-label="Traffic experiment">
    <div className={s.line}><small>TRY IT · ONE SECOND OF TRAFFIC</small><b>{rate.toLocaleString("en-US")} / s</b></div>
    <div className={s.flow}>
      <div><UsersRound/><span>Users</span></div><ArrowRight/>
      <div><Server/><span>App</span></div><ArrowRight/>
      <div data-busy={!!waiting}><Database/><span>Database</span></div>
    </div>
    <label>Drag to change demand
      <input type="range" min="100" max="2000" step="100" value={rate} onChange={e=>set(+e.target.value)}/>
    </label>
    <div className={s.line}><span>Database limit · 1,000/s</span><strong data-busy={!!waiting}>{waiting?waiting+" join the queue":"No queue growth"}</strong></div>
    <small>Assume one database request per user and enough app capacity.</small>
  </section>;
}

function subscribeDraft(refresh:()=>void){
  window.addEventListener("storage",refresh);
  window.addEventListener("pageshow",refresh);
  return ()=>{window.removeEventListener("storage",refresh);window.removeEventListener("pageshow",refresh)};
}
function readDraft(id:string){
  try{return localStorage.getItem(draftKey(id))??""}catch{return ""}
}
function draftTitle(raw:string,id:string){
  try{
    if(!raw) return null;
    const draft=JSON.parse(raw);
    const mission=path.find(p=>p.id===id)?.course.missions.find(m=>m.id===draft.mission);
    if(!mission || !draft.layout?.boxes?.length && !draft.hasNodes) return null;
    return draft.guided?mission.title:"Sandbox";
  }catch{return null}
}
function ResumeDraft({id,name}:{id:string;name:string}){
  const title=draftTitle(useSyncExternalStore(subscribeDraft,()=>readDraft(id),()=>""),id);
  return title?<Link className={s.resume} href={"/playground/"+id}>
    Resume {name} draft · {title} <ArrowRight size={14}/>
  </Link>:null;
}

export function BeginnerPath(){
  const {records,unavailable}=useHistory();
  const items=pathStatus(records);
  const count=items.reduce((sum,item)=>sum+item.count,0);
  const next=Object.keys(records).reverse().map(id=>items.find(p=>p.id===id && p.count && !p.complete)).find(Boolean)??items.find(p=>!p.complete);
  return <div className={s.home}>
    <div className={s.hero}>
      <div>
        <small>SYSFORGE / BEGINNER PATH</small>
        <h1>Learn system design<br/><em>by building systems.</em></h1>
        <p>Wire up a service, turn up the traffic and see where requests start waiting. Change your design and test it again.</p>
        <div className={s.actions}>
          <Link href={next?.href??items[0].href}>{!next?"Revisit the path":count?"Continue · "+next.name:"Start with URL Shortener"} <ArrowRight size={17}/></Link>
          <Link href="/playground/url-shortener?mode=sandbox">Open sandbox</Link>
        </div>

      </div>
      <Preview/>
    </div>
    <div className={s.line} id="beginner">
      <h2>Beginner learning path</h2>
      <div className={s.progress}><progress aria-label="Completed missions" value={count} max={total}/>{count} / {total} missions</div>
    </div>
    <div className={s.cards}>
      {items.map(({id,name,course,href,complete,goal,count,next:mission},i)=>{
        const Icon=icons[i];
        return <div key={id} style={{display:"flex",flexDirection:"column"}}><Link href={href} className={s.card} style={{flex:1,"--accent":colors[i]} as React.CSSProperties}>
          <div className={s.line}><Icon size={23}/><small>0{i+1} / 05</small></div>
          <h3>{name}</h3><p>{goal}</p>
          <div className={s.ticks}>{course.missions.map(m=><i key={m.id} data-done={records[id]?.includes(m.id)}/>)}</div>
          <div className={s.line}><span>{count} / {course.missions.length} missions</span>{complete?<Check size={16}/>:<ArrowRight size={16}/>}</div>
          <small>{complete?"Completed · Review":count?"Next · "+mission.title:"Start challenge"}</small>
        </Link><ResumeDraft id={id} name={name}/></div>;
      })}
    </div>
    <div className={s.line}><span>{unavailable?"Browser storage unavailable. Progress cannot be saved.":"Completion is saved in this browser. Each visit starts a fresh simulation."}</span>
      <Link href="#curriculum">Browse all 14 tracks ↓</Link></div>
  </div>;
}
