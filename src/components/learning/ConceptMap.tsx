"use client";

import Link from "next/link";
import {useEffect,useState} from "react";
import {ArrowRight,ChevronDown,Database,Globe,MessagesSquare,Network,ShieldCheck} from "lucide-react";
import {concepts,type Topic} from "./layerA";
import {ApplyConcept} from "./PracticeLinks";
import {legacyLabDestination} from "./legacyNavigation";
import {ContinueLab} from "./ContinueLab";
import {Primer} from "./Primer";
import {useHistory} from "./history";
import s from "./conceptMap.module.css";

const icons=[Globe,Network,Database,MessagesSquare,ShieldCheck];
const topics=concepts.flatMap(l=>l.topics);
const status=(t:Topic)=>!t.action?"Planned":t.action.startsWith("0")?"Primer":"Live";
function Launch({topic,next}:{topic:Topic;next:()=>void}){
  const a=topic.action;
  const {records}=useHistory();
  if(a==="0A"||a==="0C") return <Primer concept onContinue={next} step={a} label={records.foundations?.includes(a)?"Review primer":"Try the primer"}/>;
  if(a) return <Link className={s.launch} href={"/experiments/"+a}>Open experiment <ArrowRight size={15}/></Link>;
  return <small>Planned after beginner testing</small>;
}

export function ConceptMap({missions}:{missions:Record<string,string[]>}){
  const [id,select]=useState(1);
  const index=concepts.findIndex(level=>level.topics.some(t=>t.id===id));
  const level=concepts[index];
  useEffect(()=>{
    function restore(){
      const hash=location.hash;
      if(/^#level-[0-5]$/.test(hash)||["#labs","#intermediate","#beginner","#library","#cases","#previews"].includes(hash)){
        location.replace(legacyLabDestination(hash));
        return;
      }
      const match=hash.match(/^#concept-(\d+)$/);
      const number=Number(match?.[1]);
      if(topics.some(t=>t.id===number)) select(number);
    }
    restore();
    window.addEventListener("hashchange",restore);
    return ()=>window.removeEventListener("hashchange",restore);
  },[]);
  function pick(number:number,jump=true){
    select(number);
    history.replaceState(null,"","#concept-"+number);
    if(jump&&matchMedia("(max-width:760px)").matches)
      requestAnimationFrame(()=>document.getElementById("concepts")?.scrollIntoView({block:"start"}));
  }
  return <div className={s.page}>
    <div className={s.eyebrow} id="roadmap">10 live experiments · 10 planned</div>
    <h1 className={s.roadmap}>System design roadmap</h1>
    <p>Start with a single request. Change one thing at a time and see how the system responds.</p>
    <ContinueLab missions={missions}/>
    <div className={s.grid}>
      <nav aria-label="Concept levels" className={s.levels}>
        {concepts.map((l,i)=>{
          const Icon=icons[i];
          return <button key={l.title} aria-pressed={i===index} onClick={()=>pick(l.topics[0].id)}>
            <i><Icon size={19}/></i><span><small>Level {i+1} · {l.topics.length} {l.topics.every(t=>!t.action)?"planned":"live"}</small>{l.title}</span>
          </button>;
        })}
      </nav>
      <section className={s.panel} id="concepts">
        <div className={s.eyebrow}>Level {index+1} of 5</div>
        <h2>{level.title}</h2><p>{level.goal}</p>
        <ol>{level.topics.map(t=><li key={t.id} data-current={id===t.id}>
          <button className={s.topic} aria-expanded={id===t.id} onClick={()=>pick(t.id,false)}>
            <span>{String(t.id).padStart(2,"0")}</span><b>{t.title}</b><small data-live={!!t.action}>{status(t)}</small><ChevronDown size={15}/>
          </button>
          {id===t.id&&<div className={s.detail}>
            <h3>{t.question}</h3><p>{t.experiment}</p>
            {t.requires.length>0?<div className={s.requires}>Builds on {t.requires.map(n=><button key={n} onClick={()=>pick(n)}> {topics[n-1].title}</button>)}</div>:<p>No prior knowledge needed.</p>}
            <Launch topic={t} next={()=>pick(t.id+1)}/>
            <ApplyConcept topic={t.id} compact/>
          </div>}
        </li>)}</ol>
        {index<4&&<button className={s.next} onClick={()=>pick(concepts[index+1].topics[0].id)}>Next · {concepts[index+1].title} <ArrowRight size={15}/></button>}
      </section>
    </div>
    <div className={s.bottom}>Ready to combine concepts? <Link href="/practice">Labs and progress →</Link></div>
  </div>;
}
