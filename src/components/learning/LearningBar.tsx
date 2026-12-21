"use client";

import {useState} from "react";
import {BookOpen,Lightbulb,Check,ArrowRight} from "lucide-react";
import {concepts} from "./concepts";
import type {Course,Mission,Progress} from "./course";
import s from "./learning.module.css";
import {DiagnosisPanel,TrialPanel,type ExerciseControls} from "./DiagnosisPanel";
import {identified} from "./diagnosis";

function Help({mission}:{mission:Mission}){
  const [count,reveal]=useState(0);
  const [reading,read]=useState(false);
  const concept=concepts[mission.concept];
  return <>
    <div className={s.help}>
      <button aria-label={"Learn about "+concept.title} aria-expanded={reading} onClick={()=>read(!reading)}><BookOpen size={14}/>{concept.title}</button>
      <button onClick={()=>reveal(count===3?0:count+1)}><Lightbulb size={14}/>{["Get a hint","Next hint","Reveal solution","Hide hints"][count]}</button>
    </div>
    {reading && <div className={s.read}><p>{concept.idea}</p><p>{concept.example}</p><b>Try it</b> {concept.tryIt}</div>}
    {count>0 && <div className={s.read}>{mission.hints.slice(0,count).map((text,i)=><p key={i}><b>{["Observe","Think","Solution"][i]}</b> {text}</p>)}</div>}
  </>;
}

export function LearningBar({earned,unavailable,course,guided,toggle,index,choose,progress,advice,requests,showRequests,locked,controls,compact,expandGuide}:{
  expandGuide?:()=>void;
  compact?:boolean;
  controls:ExerciseControls;
  earned:string[];unavailable:boolean;course:Course;guided:boolean;toggle:(b:boolean)=>void;index:number;choose:(i:number)=>void;
  locked?:boolean;progress:Progress;advice:string;requests:boolean;showRequests:()=>void
}){
  const {missions}=course;
  const mission=missions[index];
  const diagnosis=progress.diagnosis;
  const repairing=mission.trial && diagnosis?identified(diagnosis,mission.trial):mission.exercise && diagnosis?.incident && diagnosis.answer===diagnosis.incident.id;
  const rule=mission.trial??mission.exercise;
  const completed=new Set([...earned,...progress.done]);
  const done=completed.has(mission.id);
  const reviewing=done&&!progress.done.includes(mission.id);
  const next=missions.findIndex((m,i)=>i>index&&!completed.has(m.id));
  const remaining=next>=0?next:missions.findIndex(m=>!completed.has(m.id));
  const sequential=compact && index+1<missions.length?index+1:remaining;
  return <section className={s.bar} data-compact={compact} aria-label="Learning mode">
    <div className={s.line}>
      <div className={s.mode}>
        <button aria-pressed={guided} onClick={()=>toggle(true)}>Guided Build</button>
        <button aria-pressed={!guided} onClick={()=>toggle(false)}>Sandbox</button>
      </div>
      {guided?<><select disabled={locked} aria-label="Mission" value={index} onChange={e=>choose(+e.target.value)}>
        {missions.map((m,i)=><option key={m.id} value={i}>{completed.has(m.id)?"✓ ":""}{i+1}. {m.title}</option>)}
      </select>
      {!compact && <div className={s.track} aria-label="Mission progress">{missions.map((m,i)=>
        <button disabled={locked} key={m.id} title={m.title} aria-label={"Mission "+(i+1)+" · "+m.title} aria-current={i===index?"step":undefined} data-done={completed.has(m.id)} onClick={()=>choose(i)}>
          {completed.has(m.id)?<Check size={14}/>:i+1}
        </button>)}</div>}</>:<small>All components and experiments · Switching modes keeps your live system.</small>}
      <small>{completed.size}/{missions.length} {unavailable?"· storage unavailable":"completed"}</small>
      {guided && expandGuide && <button onClick={expandGuide}>{done&&!reviewing?"✓ Mission complete":"Show mission"}<ArrowRight size={14}/></button>}
      {guided&&!compact&&<button aria-expanded={requests} onClick={showRequests}>{course.panelLabel?(requests?"Hide panel":course.panelLabel):requests?"Hide requests":"Requests"}</button>}
    </div>
    {guided && <div className={s.body} hidden={!!expandGuide}>
      <div>{(!compact || !diagnosis) && <p>{mission.goal}</p>}
        {mission.exercise && <DiagnosisPanel rule={mission.exercise} state={diagnosis} controls={controls}/>}
        {mission.trial && <TrialPanel rule={mission.trial} state={diagnosis} controls={controls}/>}
        {done && !(compact && reviewing) && <p className={s.win} role="status">✓ {reviewing?"Previously completed · Replay this mission or continue.":mission.lesson}</p>}
        {advice && <p className={s.advice}>{advice}</p>}
      </div>
      {done && !(compact && reviewing && diagnosis) && <button disabled={locked && sequential>=0} className={reviewing && compact?undefined:s.next} onClick={()=>sequential<0?toggle(false):choose(sequential)}>
        {sequential<0?"Explore Sandbox":compact?(sequential===index+1?"Next · ":"Resume · ")+missions[sequential].title:"Next mission"}<ArrowRight size={14}/></button>}
      <Help key={mission.id+":"+!!repairing} mission={repairing && rule?{...mission,hints:rule.recoveryHints}:mission}/>
    </div>}
  </section>;
}
