import type {ReactNode} from "react";
import type {Course} from "../learning/course";
import {Help} from "../learning/LearningBar";
import {ReviewConcepts} from "../learning/PracticeLinks";
import s from "./playground.module.css";

type Position={course:Course;index:number};

export function MissionCard({course,index,title,detail,children}:Position & {
  title:string;detail:ReactNode;children?:ReactNode
}){
  return <section className={s.firstBuild} aria-label="Guided Build">
    <div aria-live="polite">
      {!course.milestones && <small>Guided Build · {index+1} of {course.missions.length} · {course.missions[index].title}</small>}
      <h2>{title}</h2>
      {detail && <p>{detail}</p>}
    </div>
    {children}
  </section>;
}

export function MissionTools({course,index,completed,unavailable,repairing,pause,children}:Position & {
  completed:number;unavailable:boolean;repairing:boolean;pause:()=>void;children?:ReactNode
}){
  const mission=course.missions[index];
  const rule=mission.trial??mission.exercise;
  return <div className={s.guideTools}>
    {!course.milestones ? <strong>{completed}/{course.missions.length} complete{unavailable?" · Storage unavailable":""}</strong>
      : unavailable && <strong>Storage unavailable</strong>}
    {children}
    <Help courseId={course.id} key={mission.id+":"+repairing} mission={repairing && rule?{...mission,hints:rule.recoveryHints}:mission}/>
    <ReviewConcepts id={course.id} mission={mission.id} pause={pause}/>
  </div>;
}
