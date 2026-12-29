"use client";

import {useEffect,useState} from "react";
import Link from "next/link";
import {ArrowRight,Check,Globe,Database,Gauge,Layers,Network,ShieldCheck} from "lucide-react";
import {levels,roadmapStatus} from "./firstJourney";
import {Primer} from "./Primer";
import {useHistory} from "./history";
import {path} from "./path";
import {intermediatePath} from "./intermediate";
import s from "./curriculum.module.css";

const icons=[Globe,Database,Gauge,Layers,Network,ShieldCheck];
const labs=[...path,...intermediatePath];
const cues:Record<string,string>={
  "0A":"Follow a browser request through DNS and HTTPS. What if the code is missing?",
  "0B":"Connect a client, an app and a database in the playground.",
  "0C":"Compare incoming traffic with completed work and explain the queue.",
  "1A":"Create a working short link, inspect its record and follow the redirect."
};
export function Curriculum(){
  const [selection,select]=useState<number>();
  useEffect(()=>{
    const hash=window.location.hash;
    if(["#labs","#intermediate","#beginner","#library"].includes(hash)) window.location.replace("/practice");
    if(hash==="#cases") window.location.replace("/practice#cases");
    if(/^#level-[0-5]$/.test(hash)) queueMicrotask(()=>select(Number(hash.at(-1))));
  },[]);
  const {records,unavailable}=useHistory();
  const roadmap=roadmapStatus(records);
  const next=roadmap.flat().find(topic=>topic.available && !topic.done);
  const recommended=next?Number(next.id[0]):0;
  const index=selection??recommended;
  const level=levels[index];
  const count=(i:number)=>roadmap[i].filter(t=>t.done).length;
  const size=(i:number)=>roadmap[i].filter(t=>t.available).length;
  function pick(i:number){
    select(i);
    window.history.replaceState(null,"","#level-"+i);
    if(window.matchMedia("(max-width:790px)").matches) requestAnimationFrame(()=>document.getElementById("level-detail")?.scrollIntoView({block:"start"}));
  }
  return <div className={s.page}>
    <div className={s.top}>
      <div><h1>Your lab path</h1><p>Build your first short link, then explore what happens as traffic grows. <Link href="/roadmap">Concept roadmap →</Link></p></div>
      <button className={s.jump} onClick={()=>pick(recommended)}>{next?.id==="0A"?"Start Level 0":next?"Continue learning":"Review"} ↓</button>
      <Link href="/practice">Practice labs <ArrowRight size={15}/></Link>
    </div>
    <div className={s.layout}>
      <section className={s.map} aria-label="Six learning levels">
        <svg aria-hidden="true" viewBox="0 0 400 500" preserveAspectRatio="none">
          <path d="M200 50V180 Q200 200 180 200H120 Q100 200 100 220V280 Q100 300 120 300H180 Q200 300 200 320V450 M200 180 Q200 200 220 200H280 Q300 200 300 220V280 Q300 300 280 300H220 Q200 300 200 320"/>
        </svg>
        {levels.map(({title},i)=>{
          const Icon=icons[i];
          const complete=size(i)>0 && count(i)===size(i);
          const label=!size(i)?"PREVIEW":complete?"PRACTICE COMPLETE":next && recommended===i?next.id==="0A"?"START HERE":"UP NEXT":count(i)+" / "+size(i);
          return <button key={title} aria-pressed={i===index} aria-controls="level-detail" onClick={()=>pick(i)}>
            <Icon size={19}/><span><small>LEVEL {i} · {label}</small>
            <strong>{title}</strong></span>
            {complete && <Check size={15}/>}
          </button>;
        })}
      </section>
      <section className={s.detail} id="level-detail" aria-label="Selected level">
        <div className={s.line}><small>LEVEL {index}</small><span>{size(index)?count(index)+" / "+size(index)+" available topics":"Preview"}</span></div>
        <h2>{level.title}</h2>
        <p>{level.question}</p>
        <p className={s.concept}>{level.concept}</p>
        <ol onClickCapture={()=>select(index)}>{roadmap[index].map(({title,id,done,target,href})=>{
          const current=next?.id===id;
          const action=done?"Review":current?"Continue":"Try";
          const lab=target && labs.find(item=>item.id===target.lab);
          const mission=lab?.course?.missions.find(m=>m.id===target.mission);
          const label=mission && !cues[id] && mission.title!==title
            ? lab?.name+" · "+mission.title : action+" · "+lab?.name;
          return <li key={id} data-current={current}>
            <span>{done?<Check aria-label="Completed" size={15}/>:id}</span>{title}
            {cues[id] && <p>{cues[id]}</p>}
            {id==="0A" || id==="0C"?<Primer step={id} label={id==="0A" && current?"Start here":action}/>:
             href?<Link href={href}>{id==="1A" && !done?"Build your link":label} →</Link>:<small>Planned</small>}
            {id==="2C" && <Link href="/experiments/scaling">Experiment · Vertical vs horizontal scaling →</Link>}
            {id==="2C" && <Link href="/experiments/load-balancing">Experiment · Load balancing →</Link>}
          </li>;
        })}</ol>
        {index<levels.length-1 && <button className={s.next} onClick={()=>pick(index+1)}>Next · {levels[index+1].title} →</button>}
        {index===5 && <Link className={s.next} href="/practice#cases">Explore design briefs →</Link>}
        {unavailable && <p>Progress cannot be saved in this browser.</p>}
      </section>
    </div>
  </div>;
}
