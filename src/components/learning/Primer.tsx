"use client";

import {useRef,useState} from "react";
import Link from "next/link";
import {ArrowRight,X} from "lucide-react";
import {useHistory} from "./history";
import {firstUrl} from "./firstJourney";
import {Preview} from "./TrafficPreview";
import s from "./primer.module.css";

export function Primer({step,label,onContinue,concept}:{step:"0A"|"0C";label:string;onContinue?:()=>void;concept?:boolean}){
  const modal=useRef<HTMLDialogElement>(null);
  const [answer,setAnswer]=useState("");
  const [prediction,predict]=useState("");
  const [tested,setTested]=useState(false);
  const trace=step==="0A";
  const ready=trace || tested;
  const correct=answer===(trace?"The app responds":"200 waiting");
  const {unavailable}=useHistory("foundations",correct?[step]:[]);
  const next=concept?(trace?"Explore latency & throughput":"Explore bottlenecks & capacity"):trace?"Wire a service":"Create your link";
  return <>
    <button type="button" className={s.launch} onClick={()=>modal.current?.showModal()}>{label} <ArrowRight size={15}/></button>
    <dialog ref={modal} className={s.modal} aria-label={trace?"Trace a request":"Read the gauges"}>
      <div className={s.top}><small>{concept?"FOUNDATIONS · PRIMER":step+" · YOUR FIRST SHORT LINK"}</small>
        <button aria-label="Close lesson" onClick={()=>modal.current?.close()}><X size={17}/></button></div>
      <h2>{trace?"Where does a click go?":"Can a busy app fall behind?"}</h2>
      {trace?<><p>Imagine a friend sends you <b>sf.test/summer</b>. The site exists, but nobody has saved the code <b>summer</b> yet.</p>
        <ol>
          <li><b>Browser</b> · Your browser is the client. It needs an address for sf.test.</li>
          <li><b>DNS</b> · Looks up the site’s network address. It never sees the code.</li>
          <li><b>HTTPS</b> · The browser makes a secure connection and sends <code>GET /summer</code> to the app.</li>
        </ol>
        <h3>What happens if only the code is missing?</h3></>:
        <><p><b>Throughput</b> counts finished requests per second. <b>Latency</b> measures how long one takes. Here the database can finish 1,000 requests each second.</p>
        <h3>At 1,200 requests per second, will a queue grow?</h3>
        <div className={s.answers}>{["Yes","No","Not sure"].map(option=>
          <button key={option} aria-pressed={prediction===option} onClick={()=>predict(option)}>{option}</button>)}</div>
        {prediction && <Preview lesson onRate={rate=>{if(rate===1200)setTested(true)}}/>}
        {prediction && !ready && <p>Move the slider to 1,200/s or use the preset.</p>}
        {ready && <h3>Starting empty at 1,200/s, what remains after one second?</h3>}</>}
      {ready && <div className={s.answers}>{(trace?["DNS fails","The app responds"]:["Nothing waiting","200 waiting","1,200 waiting"]).map(option=>
        <button key={option} aria-pressed={answer===option} onClick={()=>setAnswer(option)}>{option}</button>)}</div>}
      <div role="status">{answer && <p>{trace?correct?
        "HTTP 404 means the app received the request but couldn’t find that code. If DNS failed, the app would never receive it.":
        "DNS found sf.test. Which part of the system checks /summer? Try again.":correct?
        (prediction==="Yes"?"You predicted it. ":"The queue grew. ")+"1,200 arrived and 1,000 finished. The other 200 wait. At exactly 1,000/s the backlog stops growing, but it won’t shrink.":
        "Subtract the requests the database finished from the number that arrived. Try again."}</p>}</div>
      {correct && <>{unavailable && <p>Browser storage is unavailable. You can still continue.</p>}
        {onContinue?<button className={s.launch} onClick={()=>{modal.current?.close();onContinue()}}>{next} →</button>:
          <Link className={s.launch} href={concept?(trace?"/experiments/throughput":"/experiments/bottlenecks"):firstUrl+(trace?"wire":"link")}>{next} →</Link>}</>}
    </dialog>
  </>;
}
