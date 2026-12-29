import type {Attempt,Context, Progress} from "./course";
import type {Instance,Kind} from "../../simulation/types";

export type QueueExercise = {
  target:Kind;
  demand:number;
  threshold:number;
  prompt:string;
  prediction:string[];
  investigate:string;
  repair:string;
  reflection:string;
  recoveryHints:[string,string,string];
};

export type Diagnosis = {
  selectedNode?:string;
  evidence?:string;
  latest?:string;
  passed?:boolean;
  faultSeen?:boolean;
  prediction:string;
  incident?:{id:string; backlog:number; capacity:number};
  answer?:string;
  stableMs:number;
  sample?:{at:number; successes:number; failures:number; finished:number; waiting:number};
  recovered?:boolean;
};

export type Trial={
  target:Kind;
  locate:string;
  prompt:string;prediction:string[];investigate:string;
  question:string;choices:string[];correct:number;retry:string;
  repair:string;reflection:string;
  recoveryHints:[string,string,string];
  requireFault?:string;
  disconnect?:[string,string];
  evidence:(context:Context,event?:Attempt)=>string|undefined;
};

export function diagnoseComponent(d:Diagnosis,trial:Trial,node:Instance):Diagnosis{
  if(!d.evidence || identified(d,trial)) return d;
  return {...d,selectedNode:node.id,answer:node.type===trial.target?trial.choices[trial.correct]:undefined};
}

export function identified(d:Diagnosis,trial:Trial){
  return d.answer===trial.choices[trial.correct];
}

export function respondToTrial(p:Progress,id:string,trial:Trial,d:Diagnosis):Progress {
  const recovered=!!d.evidence && !!d.passed && (!trial.requireFault || !!d.faultSeen) && identified(d,trial);
  return {...p,diagnosis:{...d,recovered},done:recovered?[...new Set([...p.done,id])]:p.done};
}

export function recordTrial(p:Progress,id:string,trial:Trial,c:Context,passed:boolean,event?:Attempt):Progress {
  const d=p.diagnosis;
  if(!d || d.recovered || (!event && !c.tick)) return p;
  const result=trial.evidence(c,event);
  if(!result) return p;
  const faultSeen=d.faultSeen || !passed;
  const first=trial.requireFault && !d.faultSeen && !passed ? result : d.evidence??result;
  return respondToTrial(p,id,trial,{...d,evidence:first,latest:result,passed,faultSeen});
}

export function predict(prediction:string):Diagnosis {
  return {prediction,stableMs:0};
}

export function diagnose(state:Diagnosis,answer:string):Diagnosis {
  if(!state.incident || state.answer===state.incident.id) return state;
  return {...state,answer};
}

export function demand(c:Context){
  return c.nodes.filter(n=>n.type==="traffic").reduce((sum,n)=>{
    const m=c.stats.metrics[n.id];
    return sum+(m?.online?m.capacity:0);
  },0);
}

// Only live simulation ticks can advance the exercise. Edits and single
// requests invalidate a partial measurement and never count as elapsed time.
export function measure(p:Progress,c:Context,id:string,rule:QueueExercise):Progress {
  const d=p.diagnosis;
  if(!d || d.recovered) return p;
  const {metrics,elapsedMs,successes,failures}=c.stats;
  if(!d.incident){
    if(demand(c)<rule.demand) return p;
    const target=c.nodes.find(n=>n.type===rule.target && metrics[n.id]?.online &&
      metrics[n.id].backlog>=rule.threshold);
    if(!target) return p;
    const {backlog,capacity}=metrics[target.id];
    return {...p,diagnosis:{...d,incident:{id:target.id,backlog,capacity}}};
  }
  const m=metrics[d.incident.id];
  if(!m || !m.online || !c.nodes.some(n=>n.id===d.incident?.id && n.type===rule.target))
    return {...p,diagnosis:predict(d.prediction)};
  if(d.answer!==d.incident.id) return p;
  const waiting=Object.values(metrics).reduce((total,node)=>total+node.backlog,0);
  const sample={at:elapsedMs,successes,failures,finished:m.finished,waiting};
  const prev=d.sample;
  // Different service slots can leave a small residual queue upstream.
  const clear=m.backlog===0 && waiting<rule.threshold;
  const healthy=clear && prev && elapsedMs>prev.at && elapsedMs-prev.at<=100 &&
    waiting<=prev.waiting && failures===prev.failures && successes>prev.successes && m.finished>prev.finished;
  const stableMs=healthy?d.stableMs+elapsedMs-prev.at:0;
  const recovered=stableMs>=1000;
  return {...p,diagnosis:{...d,sample:clear?sample:undefined,stableMs,recovered},
    done:recovered?[...new Set([...p.done,id])]:p.done};
}
