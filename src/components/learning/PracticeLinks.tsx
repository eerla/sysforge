"use client";

import Link from "next/link";
import {usePathname,useSearchParams} from "next/navigation";
import {useRef,useState} from "react";
import {experiments,forLab,forTopic,labNames,missionUrl} from "./conceptLinks";
import s from "./practiceLinks.module.css";

export function ApplyConcept({topic,compact=false}:{topic:number;compact?:boolean}){
  const links=forTopic(topic);
  if(!links.length)return null;
  return <aside className={compact?s.inline:s.box}>
    <strong>{links[0].related?"Related practice":"Apply in a lab"}</strong>
    {links.map(item=><Link key={item.lab} href={missionUrl(item)}>
      <b>{labNames[item.lab]} →</b> {item.task}
    </Link>)}
  </aside>;
}

export function ExperimentPractice(){
  const path=usePathname();
  const params=useSearchParams();
  if(params.get("review")==="1")return <span hidden className={s.review}/>;
  const topic=experiments.find(t=>"/experiments/"+t.action===path);
  return topic?<ApplyConcept topic={topic.id}/>:null;
}

export function LabConcepts({id}:{id:string}){
  const items=forLab(id);
  if(!items.length)return null;
  return <details><summary>Concepts</summary>
    {experiments.filter(t=>items.some(c=>c.topic===t.id)).map(t=>
      <Link key={t.id} href={"/experiments/"+t.action}>{t.title}{items.find(c=>c.topic===t.id)?.related?" · Related":""} ↗</Link>)}
  </details>;
}

// Keep the actual workspace mounted, including live links, while reviewing a concept.
export function ReviewConcepts({id,mission,pause}:{id:string;mission?:string;pause:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [opened,set]=useState(false);
  const items=forLab(id,mission);
  const topics=experiments.filter(t=>items.some(c=>c.topic===t.id));
  if(!topics.length)return null;
  return <>
    <button type="button" onClick={()=>{pause();set(true);dialog.current?.showModal();}}>
      {topics.length===1?"Review "+topics[0].title:"Review concepts"}
    </button>
    <dialog aria-label="Review concepts" ref={dialog} className={s.dialog} onClose={()=>set(false)}>
      {opened&&<Review topics={topics} close={()=>dialog.current?.close()} lab={id} mission={mission}/>}
    </dialog>
  </>;
}

function Review({topics,close,lab,mission}:{topics:typeof experiments;close:()=>void;lab:string;mission?:string}){
  const [topic,pick]=useState(topics[0]);
  const match=forLab(lab,mission).find(c=>c.topic===topic.id);
  return <>
    <div className={s.header}>
      <button type="button" onClick={close}>← Back to lab</button>
      {topics.length>1?<select aria-label="Review experiment" value={topic.id}
        onChange={e=>pick(topics.find(t=>t.id===Number(e.target.value))!)}>
        {topics.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}
      </select>:<strong>{topic.title}</strong>}
      <small>Lab paused · {match?.task}</small>
    </div>
    <iframe title={topic.title} src={"/experiments/"+topic.action+"?review=1"}/>
  </>;
}
