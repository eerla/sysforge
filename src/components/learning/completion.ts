import type {Attempt,Context,Course,Mission,Progress} from "./course";

export type RunDecision={
  label:string;
  describe:(value:string)=>string;
  options:string[];
  generate?:(choice:string)=>import("../../simulation/types").Challenge["generate"];
  setting?:{kind:"limiter"|"scheduler"|"queue";field:"limit"|"burst"|"gapMs"|"maxAttempts"|"entries"};
  matches:(stats:Context["stats"],choice:string)=>boolean;
  finished:(stats:Context["stats"])=>boolean;
  feedback:(stats:Context["stats"])=>string;
};

export type RunCheck={
  decision?:RunDecision;
  prompt:string;
  predictions:string[];
  evidence:(stats:Context["stats"],baseline?:number)=>string;
  question:string;
  answers:string[];
  correct:number;
  hint:string;
  manual?:boolean;
  baseline?:(stats:Context["stats"])=>number;
  verified?:(stats:Context["stats"])=>boolean;
};

export type RunAttempt={mission:string;prediction:string;choice?:string;tested?:string;last?:string;previous?:string;baseline?:number;started?:boolean;evidence?:string;answer?:number};

export function predictRun(p:Progress,m:Mission,choice:string):Progress{
  if(!m.check?.predictions.includes(choice) || p.attempt?.started)return p;
  return {...p,attempt:{mission:m.id,prediction:choice}};
}

// A design choice is distinct from a prediction. Only a new run can test it.
export function chooseDesign(p:Progress,m:Mission,choice:string):Progress{
  const a=p.attempt;
  const rule=m.check?.decision;
  if(!a || a.mission!==m.id || a.evidence || !rule)return p;
  if(rule.setting ? !Number.isInteger(Number(choice)) || Number(choice)<=0 : !rule.options.includes(choice))return p;
  return {...p,attempt:{...a,choice,tested:undefined}};
}

export function startRun(p:Progress,m:Mission):Progress{
  const a=p.attempt;
  if(!a || a.mission!==m.id || !m.check?.predictions.includes(a.prediction))return p;
  return {...p,attempt:{mission:m.id,prediction:a.prediction,baseline:a.baseline,choice:a.choice,tested:a.choice,previous:a.last??a.previous,started:true}};
}

function award(p:Progress,id:string):Progress{
  return p.done.includes(id)?p:{...p,done:[...p.done,id]};
}

// The manual trace identifies the actual instance, even with custom names or multiple stores.
export function inspectResult(p:Progress,m:Mission,node:string):Progress{
  const target=p.inspection;
  if(!m.inspectResult || target?.mission!==m.id)return p;
  if(target.node!==node)return {...p,inspection:{...target,retry:true}};
  return award({...p,inspection:undefined},m.id);
}

export function interpretRun(p:Progress,m:Mission,answer:number):Progress{
  const a=p.attempt;
  if(!m.check || !a?.started || a.mission!==m.id || !a.evidence)return p;
  const result={...p,attempt:{...a,answer}};
  return m.check.correct===answer?award(result,m.id):result;
}

// Course observers recognize simulation outcomes. Only this layer turns a new
// outcome into credit for the active guided mission.
export function assess(course:Course,p:Progress,c:Context,event?:Attempt,connected=false):Progress{
  if(!c.guided || c.stage===undefined)return p;
  const m=course.missions[c.stage];
  if(!m)return p;
  const observed=course.observe(p,c,event);
  const result:Progress={...observed,done:p.done,attempt:p.attempt,inspection:p.inspection};
  const a=p.attempt;
  const decision=m.check?.decision;
  if(decision && c.tick && a?.mission===m.id && a.tested && !a.last && decision.finished(c.stats)){
    result.attempt={...a,last:decision.describe(a.tested)+" \u00b7 "+m.check!.evidence(c.stats)};
  }
  if(m.check?.baseline && a?.started && a.mission===m.id && c.tick && !a.baseline){
    const baseline=m.check.baseline(c.stats);
    return baseline?{...result,attempt:{...a,baseline}}:result;
  }
  if(m.check?.verified && !m.check.verified(c.stats))return result;
  if(!observed.done.includes(m.id) || p.done.includes(m.id))return result;
  if(m.check){
    if(!a?.started || a.mission!==m.id || a.evidence || (!c.tick && !m.check.manual))return result;
    const rule=m.check.decision;
    if(rule && (!a.tested || !rule.matches(c.stats,a.tested)))return result;
    const setting=rule?.setting;
    if(setting && !c.nodes.some(n=>n.type===setting.kind && c.stats.metrics[n.id]?.finished>0 &&
      n.config?.[setting.field]===Number(a.tested)))return result;
    return {...result,attempt:{...result.attempt!,evidence:m.check.evidence(c.stats,a.baseline)}};
  }
  if(m.inspectResult){
    const node=result.facts.inspectNode;
    if(event && node && c.stats.metrics[node])result.inspection={mission:m.id,node};
    return result;
  }
  if(m.trial)return observed.diagnosis?.recovered?award(result,m.id):result;
  if(m.exercise)return result; // The live recovery timer awards this mission.
  if(m.requiresConnection?connected:!!event?.trace.result)return award(result,m.id);
  return result;
}
