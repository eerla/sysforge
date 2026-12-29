import type {Context} from "./course";
import {demand,diagnose,predict,identified,type Trial,type Diagnosis,type QueueExercise} from "./diagnosis";
import s from "./learning.module.css";

export type ExerciseControls={
  direct?:boolean;
  startLoad?:()=>void;
  context:Context;
  running:boolean;
  respond:(state:Diagnosis)=>void;
};

function Steps({phase}:{phase:number}){
  return <ol aria-label="Diagnosis steps">{["Predict","Observe","Diagnose","Recover","Reflect"].map((name,i)=>
    <li key={name} aria-current={phase===i?"step":undefined}>{phase>i?"✓":i+1} {name}</li>)}</ol>;
}

function Prediction({rule,respond}:{rule:Trial|QueueExercise;respond:ExerciseControls["respond"]}){
  return <><p>{rule.prompt} Make a guess to begin. You can be wrong.</p>
    {rule.prediction.map(choice=><button key={choice} aria-label={"Predict "+choice} onClick={()=>respond(predict(choice))}>{choice}</button>)}</>;
}

export function TrialPanel({rule,state,controls}:{rule:Trial;state?:Diagnosis;controls:ExerciseControls}){
  const {respond,running}=controls;
  const correct=state && identified(state,rule);
  const phase=state?.recovered?4:correct?3:state?.evidence?2:state?1:0;
  return <div className={s.exercise}>
    <Steps phase={phase}/>
    {!state?<Prediction rule={rule} respond={respond}/>:<>
      <small>Your prediction · {state.prediction}</small>
      {!state.evidence?<p>{running?"Watching the simulation. Wait for the final result.":rule.investigate}</p>:<>
        <p role="status">First result · {state.evidence}</p>
        {state.latest!==state.evidence && <strong>Latest result · {state.latest}</strong>}
        {rule.requireFault && !state.faultSeen && state.passed?<p>{rule.requireFault}</p>:state.recovered?<p>{rule.reflection}</p>:correct?
          <p>{state.selectedNode && <strong>{state.selectedNode} · {state.answer}. </strong>}{running?"Checking your changes against the same workload…":rule.repair}</p>:
          <>
            {controls.direct && <p>Click a component · {rule.locate}</p>}
            <p>{controls.direct?"Or answer here · ":""}{rule.question}</p>
            {rule.choices.map(answer=><button key={answer} aria-pressed={answer===state.answer}
              onClick={()=>respond({...state,selectedNode:undefined,answer})}>{answer}</button>)}
            {(state.answer || state.selectedNode) && <p role="status" className={s.advice}>{state.selectedNode && state.selectedNode+" · "}{rule.retry}</p>}
          </>}
      </>}
    </>}
  </div>;
}

export function DiagnosisPanel({rule,state,controls}:{
  rule:QueueExercise;state?:Diagnosis;controls:ExerciseControls
}){
  const {context,running,respond}=controls;
  const {incident,answer,recovered}=state??{};
  const identified=incident && answer===incident.id;
  const phase=recovered?4:identified?3:incident?2:state?1:0;
  const rate=demand(context);
  const metrics=context.stats.metrics;
  const target=incident && metrics[incident.id];
  const waiting=target?.backlog;
  const retry=state && !incident && rate>=rule.demand && context.stats.elapsedMs>0;
  return <div className={s.exercise}>
    <Steps phase={phase}/>
    {!state?<Prediction rule={rule} respond={respond}/>:
      <>
        <small>Your prediction · {state.prediction}</small>
        {!incident?<>{controls.startLoad ? <>
          <p>Watch where requests start waiting. Traffic pauses automatically once {rule.threshold} are queued.</p>
          {!running && <button onClick={controls.startLoad}>Run at {rule.demand.toLocaleString("en-US")} requests/s</button>}
        </> : <p>Set traffic to {rule.demand.toLocaleString("en-US")}/s and Apply. {running?"Watching for a queue…":"Press Run."} The simulation pauses when {rule.threshold} requests are waiting.</p>}
          <strong>Current demand · {rate}/s</strong>
          {retry && <p>{rule.investigate}</p>}
        </>:!identified?<><p role="status">Paused with a backlog. {controls.direct?"Click the component on the canvas with":"Which component has"} at least {rule.threshold} requests waiting{controls.direct?".":"?"}</p>
          {controls.direct?<label>Or choose a node <select aria-label="Diagnose component" value={answer??""}
            onChange={e=>respond(diagnose(state,e.target.value))}><option disabled value="">Choose…</option>
            {context.nodes.map(n=><option key={n.id}>{n.id}</option>)}</select></label>:
            context.nodes.map(n=><button key={n.id} aria-pressed={answer===n.id}
              onClick={()=>respond(diagnose(state,n.id))}>{n.id}</button>)}
          {answer && <p className={s.advice}>Look again. Compare the queued counts, not the number processed.</p>}
        </>:<>
          <p>Observed · {rule.target} ({incident.id}) had capacity for {incident.capacity}/s and {incident.backlog} waiting.</p>
          {recovered?<><strong>At recovery · {incident.backlog} → 0 waiting · 1.0 s healthy</strong><p>{rule.reflection}</p></>:<>
            <p>{rule.repair}</p>
            <strong>{incident.id} · {waiting??"—"} waiting · {(state.stableMs/1000).toFixed(1)} / 1.0 s healthy</strong>
            {!target?.online && <p>Bring the original component online to verify recovery.</p>}
            {running && !waiting && !state.stableMs && <p>Checking for successful traffic through {incident.id} without failures.</p>}
          </>}
        </>}
      </>}
  </div>;
}
