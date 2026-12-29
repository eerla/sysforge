import {useEffect,useRef} from "react";
import type {RunAttempt,RunCheck} from "./completion";
import s from "./runCheck.module.css";

export function RunCheckPanel({rule,attempt,running,finished,predict,answer,choose,stats}:{
  rule:RunCheck;attempt?:RunAttempt;running:boolean;finished:boolean;
  choose:(choice:string)=>void;stats:Parameters<RunCheck["evidence"]>[0];
  predict:(choice:string)=>void;answer:(choice:number)=>void;
}){
  const result=useRef<HTMLSpanElement>(null);
  useEffect(()=>{
    if(!attempt?.evidence)return;
    const frame=requestAnimationFrame(()=>{
      const card=result.current?.closest("section");
      if(card && card.getBoundingClientRect().top<64)card.scrollIntoView({block:"start"});
    });
    return ()=>cancelAnimationFrame(frame);
  },[attempt?.evidence]);
  if(attempt?.evidence)return <span ref={result} className={s.check}>
    {attempt.previous && <span>Previous test {attempt.previous}</span>}
    <strong>{attempt.last??attempt.evidence}</strong> · You predicted “{attempt.prediction}”
    <span>{rule.question}</span>
    {rule.answers.map((choice,index)=><button key={choice} onClick={()=>answer(index)}
      aria-pressed={attempt.answer===index}>{choice}</button>)}
    {attempt.answer!==undefined && <span role="status">Try again · {rule.hint}</span>}
  </span>;
  if(running && rule.decision && !attempt?.tested)return <span>Exploration run. Choose a prediction and a setting before the next run for credit.</span>;
  if(running)return <span>{attempt?.started?"Watch the run and compare it with your prediction.":"Baseline only · Make a prediction before your next run to earn credit."}</span>;
  if(attempt && rule.decision){
    const decision=rule.decision;
    return <span className={s.check}>
      {finished && attempt.previous && <span>Previous test {attempt.previous}</span>}
      {finished && attempt.last && <span>Last test {attempt.last}</span>}
      {finished && attempt.tested && <span role="status">{decision.feedback(stats)}</span>}
      <span>{decision.label} {Array.from(new Set([...decision.options,...(attempt.choice?[attempt.choice]:[])])).map(option=><button key={option}
        aria-pressed={attempt.choice===option} onClick={()=>choose(option)}>{option}</button>)}
        <small>{attempt.choice?finished?"Press Run again to test it.":"Press Run to test it.":"Choose a value before running for credit."}</small>
      </span>
    </span>;
  }
  if(attempt)return <span>
    You predicted “{attempt.prediction}”. {finished && attempt.started?
      "The target wasn’t met. Inspect the results, adjust the design and run again.":
      finished?"Choose Run again to test it.":rule.manual?"Publish a message and advance the clock, or press Run.":"Press Run to test it."}
  </span>;
  return <span className={s.check}>
    {finished?"Baseline recorded. ":""}{rule.prompt}
    <span>{rule.predictions.map(choice=><button key={choice} aria-label={"Predict "+choice} onClick={()=>predict(choice)}>{choice}</button>)}
      <small>Predict before running for credit. A wrong guess is fine.</small>
    </span>
  </span>;
}
