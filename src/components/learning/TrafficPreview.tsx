"use client";
import {useState} from "react";
import {ArrowRight,UsersRound,Server,Database} from "lucide-react";
import s from "./path.module.css";

import {traffic} from "./firstJourney";
export function Preview({lesson=false,onRate}:{lesson?:boolean;onRate?:(rate:number)=>void}){
  const [rate,set]=useState(lesson?500:1200);
  const {waiting,completed}=traffic(rate);
  function change(value:number){set(value);onRate?.(value)}
  return <section className={s.preview} aria-label="Traffic experiment">
    <div className={s.line}><small>TRY IT · ONE SECOND OF TRAFFIC</small><b>{rate.toLocaleString("en-US")} / s</b></div>
    <div className={s.flow}>
      <div><UsersRound/><span>Users</span></div><ArrowRight/>
      <div><Server/><span>App</span></div><ArrowRight/>
      <div data-busy={!!waiting}><Database/><span>Database</span></div>
    </div>
    <label>Drag to change demand
      <input type="range" min="100" max="2000" step="100" value={rate} onChange={e=>change(+e.target.value)}/>
    </label>
    {lesson && <div className={s.line}><button onClick={()=>change(500)}>Try 500/s</button><span>{completed.toLocaleString("en-US")} finished</span><button onClick={()=>change(1200)}>Try 1,200/s</button></div>}
    <div className={s.line}><span>Database limit · 1,000/s</span><strong data-busy={!!waiting}>{waiting?waiting+" join the queue":"No queue growth"}</strong></div>
    <small>Assume one database request per user and enough app capacity.</small>
  </section>;
}

