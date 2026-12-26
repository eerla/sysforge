import {useEffect,useState} from "react";
import {routingDemo,type Setup} from "@/simulation/balancing";
import b from "./balance.module.css";

export function RoutingDemo({config}:{config:Setup}){
  const [step]=useState(()=>routingDemo(config));
  const [playing,play]=useState(false);
  const [recent,show]=useState<ReturnType<typeof step>[]>([]);
  const last=recent.at(-1);
  const {servers,method}=config;
  const total=servers.reduce((sum,n)=>sum+(n.online?n.weight:0),0);
  useEffect(()=>{
    if(!playing) return;
    const timer=setInterval(()=>{
      const next=step();
      show(old=>[...old.slice(-5),next]);
    },900);
    return ()=>clearInterval(timer);
  },[playing,step]);
  return <div className={b.demo}>
    <p>{method==="round"?"Imagine taking turns at checkout counters. This works well for similar servers doing similar jobs. A slow counter still gets its turn.":
      method==="weighted"?"A larger counter gets more turns. Use weights when capacities differ predictably. A slowdown won’t change the weights automatically.":
      "Each unfinished request holds one connection here, even while waiting. When jobs take different amounts of time, count open connections to find the least occupied server. Ties rotate."}</p>
    <small>Separate example · one arrival per millisecond using your servers. Changes to routing or servers restart this example.</small>
    <div className={b.buttons}>
      <button onClick={()=>{play(false);const next=step();show([...recent.slice(-5),next])}}>Send one request</button>
      <button onClick={()=>play(!playing)}>{playing?"Pause slow motion":"Slow motion"}</button>
    </div>
    <div className={b.decisions}>{servers.map((n,i)=><span data-chosen={last?.target===n.id} key={n.id}>
      <b>{n.id}</b> {!n.online?"Offline":method==="weighted"?n.weight+" of "+total+" shares":method==="least"?(last?.open[i]??0)+" open before": "Equal turns"}
    </span>)}</div>
    <p aria-live="polite">{last?"Request "+last.number+(last.target?" → "+last.target:" failed. No healthy server."):"Which server will get the first request?"}</p>
    {recent.length>1&&<small>Recent destinations · {recent.map(n=>n.target||"Failed").join(" → ")}</small>}
  </div>;
}
