import {useEffect,useState} from "react";
import {capacity,cost,preset,routed,type Design} from "@/simulation/scaling";
import {pairedRun,readSaved,type EventType} from "@/simulation/scalingPair";
import s from "./scaling.module.css";

const key="sysforge.scaling.designs.v1";
const fmt=(n:number)=>n.toLocaleString("en-US");
type Side=ReturnType<ReturnType<typeof pairedRun>["view"]>["sides"][number];
function Diagram({side,rate,active}:{side:Side;rate:number;active:boolean}){
  const {design:d,frame:f}=side;
  const live=d.servers.filter(n=>n.online && routed(d,n) && d.lb?.online!==false);
  const available=Math.min(d.lb?.capacity??Infinity,live.reduce((sum,n)=>sum+capacity(n),0));
  return <div className={s.mini}>
    <b>${cost(d)}/mo</b><span>{fmt(available)}/s capacity</span>
    <div className={s.map} data-playing={active}>
      <div>Users · {fmt(rate)}/s</div>
      {d.lb&&<div data-state={d.lb.online?"on":"off"}>Balancer · {d.lb.online?fmt(d.lb.capacity)+"/s":"offline"}</div>}
      <div className={s.pool} data-routed={live.length>0}>{d.servers.map(n=>{
        const waiting=f.metrics[n.id].backlog;
        const status=!n.online?"off":!live.includes(n)?"idle":waiting>10?"busy":"on";
        return <div key={n.id} data-state={status}><b>{n.id} · {n.cores} cores</b>
          <span>{status==="off"?"Offline":status==="idle"?"Idle":fmt(waiting)+" waiting"}</span>
          <i style={{width:(100*waiting/3000)+"%"}}/></div>;
      })}</div>
    </div>
    <div className={s.results}>{[["Completed/s",fmt(f.completed)],["Waiting",fmt(f.waiting)],["Failed/s",fmt(f.failed)],["95% within",f.p95?fmt(f.p95)+" ms":"—"]].map(([label,value])=>
      <div key={label}>{label}<b>{value}</b></div>)}</div>
  </div>;
}

function Race({left,right,event,choose}:{left:Design;right:Design;event:EventType;choose:(event:EventType)=>void}){
  const [run,start]=useState(()=>pairedRun(left,right,event));
  const [view,show]=useState(run.view);
  const [paused,pause]=useState(false);
  const done=view.seconds>=12;
  useEffect(()=>{
    if(paused||done) return;
    const timer=setInterval(()=>show(run.tick()),250);
    return ()=>clearInterval(timer);
  },[run,paused,done]);
  function play(next:EventType){
    const fresh=pairedRun(left,right,next);
    start(fresh);show(fresh.view());choose(next);pause(false);
  }
  return <>
    <div className={s.row}>
      <button onClick={()=>play("steady")} aria-pressed={event==="steady"}>Steady traffic</button>
      <button onClick={()=>play("spike")} aria-pressed={event==="spike"}>Test traffic spike</button>
      <button onClick={()=>play("failure")} aria-pressed={event==="failure"}>Fail one server</button>
      <button onClick={()=>done?play(event):pause(!paused)}>{done?"Replay":paused?"Resume test":"Pause test"}</button>
    </div>
    <p>{event==="failure"?"The largest active server in each design goes offline. Watch where its requests go.":event==="spike"?"Both get 4,000/s for two seconds, then 2,000/s. Which queue clears first?":"Both receive 2,000/s. Try a failure to see how much capacity survives."}</p>
    <div className={s.clock}>{done?"Finished":paused?"Paused":"Testing"} · {view.seconds.toFixed(1)} / 12 s <progress max={12} value={view.seconds}/></div>
    <div className={s.pair}>{view.sides.map((side,i)=><Diagram key={i} side={side} rate={view.rate} active={!paused&&!done}/>)}</div>
    {done&&<p role="status">{view.sides.map((side,i)=><span key={i}><strong>{i?"Right":"Left"}</strong> · {fmt(side.failed)} failures over 12 seconds, {fmt(side.frame.waiting)} waiting at the end. </span>)}
      {event==="failure"?"A balancer can redirect work only if another server is available. Spare capacity determines whether it keeps up.":event==="spike"?"Matching incoming traffic leaves no spare capacity to clear a backlog.":"Compare what each costs, then try losing a server."}</p>}
  </>;
}

export function Designs({design,reset}:{design:Design;reset:()=>void}){
  const [saved,store]=useState<Design[]>([]);
  const [open,toggle]=useState(false);
  const [event,choose]=useState<EventType>("steady");
  const [selection,select]=useState([-2,-3]);
  const [notice,tell]=useState("");
  useEffect(()=>{
    const timer=setTimeout(()=>{try{
      const items=readSaved(localStorage.getItem(key));
      if(items.length) store(items);
    }catch{tell("Saved designs unavailable. You can still compare in this tab.")}},0);
    return ()=>clearTimeout(timer);
  },[]);
  function update(items:Design[],message:string){
    store(items);
    try{localStorage.setItem(key,JSON.stringify(items));tell(message)}
    catch{tell(message+" Changes only last in this tab.")}
  }
  function save(){
    const match=saved.findIndex(d=>JSON.stringify(d)===JSON.stringify(design));
    if(match>=0){tell("Already saved as Design "+(match+1)+".");return}
    update([...saved,design],"Design "+(saved.length+1)+" saved. Change the setup or reset to try another.");
    select(defaultPair());
  }
  function defaultPair(){
    const index=saved.findLastIndex(d=>JSON.stringify(d)!==JSON.stringify(design));
    return [-2,index>=0?index:design.servers.length>1?-1:-3];
  }
  const options=[{id:-2,name:"Current setup",d:design},...saved.map((d,i)=>({id:i,name:"Design "+(i+1),d})),
    {id:-1,name:"Example · one large",d:preset(1,8)},{id:-3,name:"Example · four small",d:preset(4)}];
  options.push({id:-4,name:"Example · spare server",d:preset(5)});
  const pair=selection.map(id=>options.find(o=>o.id===id)??options[0]);
  return <section id="compare" className={s.panel}>
    <div className={s.row}><button className={s.accent} onClick={save}>Save design</button>
      <button aria-expanded={open} onClick={()=>{if(!open) select(defaultPair());toggle(!open)}}>{open?"Close comparison":"Compare designs"}</button>
      <button onClick={()=>{reset();tell("Live setup reset. Saved designs are unchanged.")}}>Reset</button></div>
    <small role="status">{notice|| (saved.length?saved.length+" saved in this browser. ":"")+"Save the architecture only. Traffic and queues stay in the live experiment."}</small>
    {open&&<>
      <h2>Same traffic, two designs</h2>
      <p>Each test starts both copies with empty queues and the same warm-up. The live experiment continues separately.</p>
      <div className={s.pair}>{pair.map((o,i)=><div key={i}>
        <select aria-label={i?"Right design":"Left design"} value={o.id} onChange={e=>select(selection.map((v,j)=>i===j?+e.target.value:v))}>
          {options.map(item=><option key={item.id} value={item.id}>{item.name} · {item.d.servers.map(n=>n.cores).join("+")} cores · ${cost(item.d)}</option>)}
        </select>
      </div>)}</div>
      {JSON.stringify(pair[0].d)===JSON.stringify(pair[1].d)&&<p>Both sides have the same design. Choose another setup to see a difference.</p>}
      <Race key={JSON.stringify(pair)} left={pair[0].d} right={pair[1].d} event={event} choose={choose}/>
    </>}
  </section>;
}
