"use client";

import Link from "next/link";
import {useEffect,useSyncExternalStore} from "react";
import {ArrowRight,Check} from "lucide-react";
import {draftKey} from "./resume";
import {path,pathStatus} from "./path";
import {intermediatePath,intermediatePathStatus} from "./intermediate";
import {useHistory} from "./history";
import {topicForMission} from "./firstJourney";
import {CASE_STUDIES,casePractice} from "@/content/catalog";
import s from "./roadmap.module.css";

const courses=[...path,...intermediatePath];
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
    const mission=courses.find(p=>p.id===id)?.course?.missions.find(m=>m.id===draft.mission);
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


export function LabMap(){
  const {records,unavailable}=useHistory();
  const items=[...pathStatus(records),...intermediatePathStatus(records)];
  useEffect(()=>{
    const hash=window.location.hash;
    if(hash==="#cases" || hash==="#previews"){
      const panel=document.querySelector<HTMLDetailsElement>(hash);
      if(panel){panel.open=true;panel.scrollIntoView()}
    }
  },[]);
  return <div className={s.page}>
    <h1>Practice labs</h1>
    <p>Pick up a saved design or start a mission. See your progress on the <Link href="/practice/path">lab path</Link>.</p>
    <p>Concept experiments · <Link href="/experiments/networking">Networking</Link> · <Link href="/experiments/throughput">Requests, latency & throughput</Link> · <Link href="/experiments/bottlenecks">Bottlenecks &amp; capacity</Link> · <Link href="/experiments/scaling">Vertical vs horizontal scaling</Link> · <Link href="/experiments/load-balancing">Load balancing →</Link></p>
    {unavailable && <p>Progress cannot be saved in this browser.</p>}
    {items.map(({id,name,goal,course,complete,count,next,href})=>{
      if(!course || !next) return null;
      const topic=topicForMission(id,next.id);
      const brief=CASE_STUDIES.find(item=>casePractice(item.slug)==="/playground/"+id);
      return <section className={s.row} key={id} id={id}>
        <div>
          <h2>{name} <small>{count} / {course.missions.length}</small></h2>
          <div className={s.actions}>
            {topic && <Link href={"/practice/path#level-"+topic[0]}>Level {topic[0]}</Link>}
            <details>
              <summary>Missions</summary>
              <p>{goal}</p>
              {course.missions.map(m=><Link key={m.id} href={"/playground/"+id+"?mission="+encodeURIComponent(m.id)}>
                {records[id]?.includes(m.id) && <Check size={14}/>}{m.title}
              </Link>)}
              <Link href={"/playground/"+id+"?mode=sandbox"}>Open sandbox ↗</Link>
            </details>
            {brief && <Link href={"/problems/"+brief.slug}>Design brief</Link>}
          </div>
        </div>
        <div className={s.links}>
          <Link href={href}>{complete?"Review":count?"Continue":"Start"} · {next.title} <ArrowRight size={14}/></Link>
          <ResumeDraft id={id} name={name}/>
        </div>
      </section>;
    })}
    <details id="cases" className={s.extra}>
      <summary>More design briefs</summary>
      <p>These systems have a design brief only.</p>
      {CASE_STUDIES.filter(item=>!casePractice(item.slug)).map(item=>
        <Link key={item.slug} href={"/problems/"+item.slug}>{item.title}</Link>)}
    </details>
    <details id="previews" className={s.extra}>
      <summary>Unfinished prototypes</summary>
      <p>These experiments contain sample content from other systems.</p>
      {intermediatePath.filter(p=>!p.course).map(p=><Link key={p.id} href={"/playground/"+p.id}>{p.name}</Link>)}
    </details>
  </div>;
}
