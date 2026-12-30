"use client";

import Link from "next/link";
import {useEffect,useState,useSyncExternalStore} from "react";
import {ArrowRight,Check,ChevronDown,ChevronRight,Link2,FileText,Gauge,Bell,Globe,MessagesSquare,Newspaper,Boxes,Trophy} from "lucide-react";
import {concepts} from "./concepts";
import {LabConcepts} from "./PracticeLinks";
import {briefs,labFor} from "@/simulation/engineering";
import {draftKey} from "./resume";
import {missionGroups} from "./milestones";
import {path,pathStatus,total} from "./path";
import {intermediatePath,intermediatePathStatus} from "./intermediate";
import {useHistory} from "./history";
import {Primer} from "./Primer";
import {ARCHIVED_LAB_SLUGS,TRACKS,CASE_STUDIES,casePractice} from "@/content/catalog";
import s from "./roadmap.module.css";

const icons:Record<string,typeof Link2>={
  "url-shortener":Link2,pastebin:FileText,"rate-limiter":Gauge,notifications:Bell,
  "web-crawler":Globe,"chat-application":MessagesSquare,"news-feed":Newspaper
};
const topics:Record<string,Record<string,string>>={
  "url-shortener":{wire:"Request flow",link:"Data storage",load:"Bottlenecks",hit:"Caching",fresh:"Cache invalidation",share:"Load balancing",survive:"Fault tolerance",replica:"Read replicas",shard:"Sharding"},
  pastebin:{Save:"Database limits",Split:"Object storage",Expire:"Expiration across stores"},
  "rate-limiter":{Fixed:"Fixed windows",Bucket:"Token buckets",Rolling:"Rolling request counts",Counter:"Shared state"},
  notifications:{Intake:"Acceptance vs delivery",Delivery:"Message queues",Burst:"Traffic spikes",Consumers:"Worker scaling",Recovery:"Preventing duplicate sends"},
  "web-crawler":{Discover:"Work queues",Pace:"Request spacing",Cycle:"Tracking visited pages",Retry:"Failed downloads"}
};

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
    const lab=labFor(id);
    if(lab&&draft.challenge===briefs[lab].slug)return "Challenge";
    return draft.guided?mission.title:"Sandbox";
  }catch{return null}
}
function LabAction({id,href,title,count,complete}:{id:string;href:string;title:string;count:number;complete:boolean}){
  const draft=draftTitle(useSyncExternalStore(subscribeDraft,()=>readDraft(id),()=>""),id);
  const action=complete?"Review":count || draft===title?"Continue":"Start";
  return <Link className={s.primary} href={href}>{action} · {title} <ArrowRight size={15}/></Link>;
}

function SavedWorkspace({id,name,next}:{id:string;name:string;next:string}){
  const title=draftTitle(useSyncExternalStore(subscribeDraft,()=>readDraft(id),()=>""),id);
  if(!title || title===next)return null;
  const lab=labFor(id);
  const suffix=title==="Challenge"&&lab?"?mode=sandbox&challenge="+briefs[lab].slug:"";
  return <Link className={s.resume} aria-label={"Open "+name+" saved workspace · "+title} href={"/playground/"+id+suffix}>
    Saved workspace · {title} <ArrowRight size={14}/>
  </Link>;
}

export function LabMap({archive=false}:{archive?:boolean}){
  const {records,unavailable}=useHistory();
  const [expanded,setExpanded]=useState<string>();
  const beginner=pathStatus(records);
  const more=intermediatePathStatus(records);
  useEffect(()=>{
    function reveal(){
      const id=window.location.hash.slice(1);
      if(!archive && ["intermediate","cases","previews","archive","chat-application","news-feed"].includes(id)){
        window.location.replace("/archive#"+id);
        return;
      }
      const target=document.getElementById(id);
      if(!target)return;
      for(let panel=target.closest("details");panel;panel=panel.parentElement?.closest("details")??null) panel.open=true;
      target.scrollIntoView({block:"start"});
    }
    reveal();
    window.addEventListener("hashchange",reveal);
    return ()=>window.removeEventListener("hashchange",reveal);
  },[archive]);
  function row({id,name,goal,course,complete,count,next,href}:typeof beginner[number]|typeof more[number]){
      if(!course || !next) return null;
      const lab=labFor(id);
      const brief=CASE_STUDIES.find(item=>casePractice(item.slug)==="/playground/"+id);
      const open=expanded===id;
      const Icon=icons[id]??Boxes;
      const base="/playground/"+id;
      return <section className={s.card} key={id} id={id} data-open={open} aria-labelledby={id+"-title"}>
        <div className={s.header}>
          <span className={s.icon}><Icon size={21} aria-hidden/></span>
          <div className={s.info}>
            <h2 id={id+"-title"}>{name}</h2>
            <p>{goal}</p>
            <div className={s.progress}>
              <progress value={count} max={course.missions.length} aria-label={name+" missions completed"}/>
              {count} of {course.missions.length} complete
            </div>
          </div>
          <div className={s.actions}>
            <LabAction id={id} href={href} title={next.title} count={count} complete={complete}/>
            <button type="button" aria-expanded={open} aria-controls={id+"-missions"} onClick={event=>{
              const card=event.currentTarget.closest("section");
              setExpanded(open?undefined:id);
              if(!open)requestAnimationFrame(()=>card?.scrollIntoView({block:"start"}));
            }}>{open?"Hide":"View"} missions <ChevronDown size={15}/></button>
          </div>
        </div>
        <div id={id+"-missions"} className={s.panel} hidden={!open}>
          <SavedWorkspace id={id} name={name} next={next.title}/>
          {missionGroups(course).map(({title,start,missions},i)=><div key={start}>
          <h3>{course.milestones?`Milestone ${i+1} · ${title}`:title}</h3>
          <ol className={s.list} start={start+1}>
            {missions.map((mission,j)=>{
              const index=start+j;
              const done=records[id]?.includes(mission.id);
              const current=!complete && next.id===mission.id;
              const topic=topics[id]?.[mission.id]??concepts[mission.concept].title;
              return <li key={mission.id}>
                <Link href={base+"?mission="+encodeURIComponent(mission.id)} aria-current={current?"step":undefined} data-done={!!done}>
                  <span className={s.number}>{String(index+1).padStart(2,"0")}</span>
                  <strong>{mission.title}</strong>
                  <span className={s.topic}>{topic===mission.title?mission.goal:topic}</span>
                  <span className={s.state}>{done?<><Check size={15}/> Done</>:current?"Up next":<ChevronRight size={15}/>}</span>
                </Link>
              </li>;
            })}
          </ol>
          </div>)}
          <h3>Practice independently</h3>
          <div className={s.practice}>
            <Link href={base+"?mode=sandbox"}><Boxes size={19}/><span><strong>Sandbox</strong>Build and test your own design</span><ArrowRight size={16}/></Link>
            {lab&&<Link href={base+"?mode=sandbox&challenge="+briefs[lab].slug}><Trophy size={19}/><span><strong>{course.finalChallenge?"Final challenge":"Challenge"}</strong>{course.finalChallenge??briefs[lab].title}</span><ArrowRight size={16}/></Link>}
          </div>
          <h3>Optional resources</h3>
          <div className={s.resources}>
            {id==="url-shortener"&&<>
              <Primer step="0A" label={(records.foundations?.includes("0A")?"✓ ":"")+"Trace a request"}/>
              <Primer step="0C" label={(records.foundations?.includes("0C")?"✓ ":"")+"Read the gauges"}/>
            </>}
            <LabConcepts id={id}/>
            {brief && <Link href={"/problems/"+brief.slug}>Design brief</Link>}
          </div>
        </div>
      </section>;
  }
  if(archive)return <div className={s.page}>
    <Link href="/practice">← Practice labs</Link>
    <h1>Other labs and archive</h1>
    <p>These materials are separate from the five guided labs and their progress.</p>
    <details id="intermediate" className={s.extra}>
      <summary>Intermediate labs · Chat Application and News Feed</summary>
      {more.map(row)}
    </details>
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
    <details id="archive" className={s.extra}>
      <summary>Archive · earlier labs and topic outlines</summary>
      <p>These earlier materials use a different format. They do not count toward guided missions.</p>
      {ARCHIVED_LAB_SLUGS.map(slug=><Link key={slug} href={"/labs/"+slug}>{slug.split("-").map(w=>["rag","llm","url"].includes(w)?w.toUpperCase():w[0].toUpperCase()+w.slice(1)).join(" ")}</Link>)}
      <details><summary>Topic outlines</summary>
        {TRACKS.map(t=><Link key={t.id} href={"/tracks/"+t.id}>{t.title}</Link>)}
      </details>
    </details>
  </div>;

  return <div className={s.page}>
    <h1>Practice labs</h1>
    <div className={s.summary} role="status">
      {beginner.length} labs · {total} missions · <strong>{beginner.reduce((sum,lab)=>sum+lab.count,0)} completed</strong>
    </div>
    <p>Start with URL Shortener. Select View missions to build with guidance, experiment freely in Sandbox or test a design against a Challenge.</p>
    {unavailable && <p>Progress cannot be saved in this browser.</p>}
    {beginner.map(row)}
    <div className={s.extra}>
      <Link href="/roadmap#concept-11">View the 10 planned concepts →</Link>
    </div>
  </div>;
}
