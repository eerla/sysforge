import {RequestReplay,useRequestReplay} from "../simulator/RequestReplay";
import type {ReceiverKey} from "../../simulation/broker";
import {deliveryReport} from "../../simulation/deliveryReport";
import type {Context} from "./course";
import s from "./runCheck.module.css";

type Choice={value:ReceiverKey;choose:(key:ReceiverKey)=>void};

export function ReceiverChoice({value,choose}:Choice){
  return <label>Recipient checks <select className={s.policy} value={value} onChange={e=>choose(e.target.value as ReceiverKey)}>
    <option value="none">Nothing</option>
    <option value="attempt">Attempt ID</option>
    <option value="message">Notification ID</option>
  </select></label>;
}


type Stats=Context["stats"];
export function RetryExperiment({stats,baseline,value,running}:{
  stats:Stats;baseline?:number;value:ReceiverKey;running:boolean;
}){
  const r=deliveryReport(stats,4);
  if(!r.done)return <span>{running?"Watch one notification below. Extra copies so far: "+r.duplicateDeliveries:"Resume the run."}</span>;
  if(!baseline || r.manualCount || !r.duplicateDeliveries)return <span>{r.issues[0]??"Run again with no check first."}</span>;
  return <span><strong className={s.warning}>{r.duplicateDeliveries} extra copies. </strong>
    {value!==stats.receiverKey?"Press Run again to test the new recipient setting.":
      stats.receiverKey==="attempt"?"Each retry gets a new attempt ID. Which ID stays the same?":
      "Choose what the recipient should remember, then press Run again."}</span>;
}

const edges=[["worker","recipient"]] as const;
const keys={none:"Nothing",attempt:"Attempt ID",message:"Notification ID"};
type Sample=NonNullable<ReturnType<typeof deliveryReport>["example"]>;

export function DeliveryReplay({stats,...props}:Choice & {stats:Stats;editable:boolean;worker?:string}){
  const sample=deliveryReport(stats,4).example;
  return <Trace key={sample?.retryId??sample?.id??"idle"} sample={sample} {...props}/>;
}

function Trace({sample:e,worker,value,choose,editable}:Choice & {sample?:Sample;worker?:string;editable:boolean}){
  const retried=e?.retryMs!==undefined;
  const frames=[
    {node:"worker",label:"The worker sends one notification."},
    {node:"recipient",label:"The inbox gets a copy. The recipient sends a confirmation back."},
    {node:"worker",lostReply:true,error:true,label:"Confirmation lost. The worker never got the reply."},
    ...(retried?[
      {node:"worker",label:"The worker tries again. Same notification, new attempt."},
      {node:"recipient",label:e.blocked?"ID already recorded. The recipient skips the extra copy and replies.":"The recipient adds a second copy and replies."},
      {node:"worker",label:e.blocked?"Confirmed. Two attempts, one inbox copy.":"Confirmed. Two attempts, two inbox copies."}
    ]:[])
  ];
  const motion=useRequestReplay(frames,1550,retried," replay");
  const i=e?motion.index:0;
  const copies=i===0?0:i>=4&&!e?.blocked?2:1;
  return <section className={s.delivery} aria-label="Notification delivery replay">
    <RequestReplay className={s.route} motion={motion} edges={edges}>
      <div data-node="worker" className={s.endpoint}>
        <b>Worker</b> <small>{i>=3?e?.retryWorker:e?.worker??worker??"Missing"}</small>
        {e?<table><thead><tr><th>Send</th><th>Notification ID</th><th>Attempt ID</th></tr></thead>
          <tbody><tr><td>First</td><td>{e.id}</td><td>{e.attemptId}</td></tr>
          {retried && <tr><td>Retry</td><td>{i>=3?e.id:"-"}</td><td>{i>=3?e.retryId:"-"}</td></tr>}</tbody></table>:
          <p>Follow one message from the worker to the inbox.</p>}
      </div>
      <span className={s.signal} data-lost={i===2}>{!e?"Delivery":i===2?"Reply lost":i===1||i>=4?"Reply":i===3?"Retry":"Send"}</span>
      <div data-node="recipient" className={s.endpoint}>
        <b>Recipient inbox</b> <small className={copies===2?s.warning:undefined}>{copies} {copies===1?"copy":"copies"}</small>
        <p>{!copies?"Waiting for delivery":e?.id+" at "+e?.firstMs+" ms"+(i>=4?(e?.blocked?" / repeat skipped":" and "+e?.retryMs+" ms"):"")}</p>
        {editable?<div role="group" aria-label="Remember for next run">Next run, remember {(["none","attempt","message"] as const).map(k=>
          <button key={k} aria-pressed={value===k} onClick={()=>choose(k)}>{keys[k]}</button>)}</div>:
          <small>Remember: {keys[value]}</small>}
      </div>
    </RequestReplay>
    {e && <div className={s.playback}><span role="status">{motion.current.label}</span>
      <div role="group" aria-label="Replay controls">{motion.controls}</div></div>}
  </section>;
}
