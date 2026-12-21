"use client";

import { useEffect, useRef, useState } from "react";
import type { RequestPanelProps } from "@/components/simulator/Playground";
import type { Experiment } from "@/components/simulator/ExperimentNotes";
import { notificationIntake } from "@/simulation/challenges";
import type { Trace } from "@/simulation/engine";
import s from "@/components/simulator/notes.module.css";

const experiments:Experiment[]=[
  {
    id:"accept",title:"What does accepted mean?",
    predict:"At which step can the server safely acknowledge a message?",
    steps:["Choose Starter. Select inbox and publish a message.",
      "Step backward to just before the write. Publish a different message and compare paths.",
      "Take inbox offline in the inspector, publish again and bring it back online."],
    watch:"Find the message ID in storage. Does the failed publish add a record?",
    explanation:"The app acknowledges a successful inbox write. Delivery to a recipient is a separate operation outside this simulation. Both servers depend on the same inbox."
  },
  {
    id:"outage",title:"Which outage hurts more?",
    predict:"Starter receives 100 messages per second. Which server could you lose without a growing queue? Write your prediction before trying it.",
    steps:["Choose Starter and Run. Inspect one, two and idle.",
      "Take one offline, watch throughput, then bring it back online.",
      "Reset run and repeat for two instead. Bring it back and look for recovery."],
    watch:"Compare queue growth, rejection counts and completed messages. Throughput is averaged since reset. Which single change would you try first?",
    explanation:"The balancer splits new work equally while both servers are online. Server two can accept 200/s alone. Server one can accept only 50/s and queue five more. An unconnected spare receives nothing."
  },
  {
    id:"transfer",title:"Transfer challenge · double the load",
    predict:"Can you sustain 200 messages per second with the existing servers? Predict the first bottleneck and the smallest fix.",
    steps:["Choose Starter. Set events to 200 requests per second and Apply.",
      "Run for a few simulated seconds. Pause, change one setting or connection, and Reset run to clear counters.",
      "Run again. Record which component limited throughput, what changed and whether a simpler design would work."],
    watch:"Check peak queue, rejected requests and throughput before and after your change. Explain why a cache would or would not help.",
    explanation:"Round robin assigns about 100/s to each connected server regardless of capacity. Raising one to 100/s can remove the bottleneck. Sending all traffic to two also handles 200/s but leaves a single point of failure. Every publish needs a write."
  }
];

function Publish({sources,send,revision,highlight}:RequestPanelProps){
  const [message,edit]=useState("Your order is ready");
  const [source,choose]=useState("");
  const origin=sources.includes(source)?source:sources[0];
  const serial=useRef(0);
  const [run,setRun]=useState<{trace:Trace;revision:number;key:string}>();
  const [index,seek]=useState(0);
  const [playing,play]=useState(false);
  const trace=run?.revision===revision?run.trace:undefined;
  const hop=trace?.steps[index];
  const last=(trace?.steps.length??0)-1;
  useEffect(()=>{
    if(!trace || !hop) return;
    highlight({...hop,previous:trace.steps[index-1]?.frame,step:index+1,total:trace.steps.length,
      status:hop.failure?"Publish failed":undefined});
    if(!playing || index>=last) return;
    const timer=setTimeout(()=>seek(index+1),500);
    return ()=>clearTimeout(timer);
  },[trace,hop,index,last,playing,highlight]);
  function move(i:number){play(false);seek(i)}
  return <section className={s.publish}>
    <p>Store a message in the inbox. A successful write means the system has accepted it. Who delivers it to the recipient? Explore that next in Asynchronous delivery.</p>
    <div><b>Publish a message</b> <small>Simulated inbox only. Nothing is sent to a recipient. Publishing pauses live traffic.</small></div>
    <form onSubmit={e=>{
      e.preventDefault();
      if(!origin || !message.trim()) return;
      const key="manual-"+(++serial.current);
      setRun({trace:send(origin,{type:"publish",key,value:message.trim()}),key,revision});
      seek(0);play(true);
    }}>
      {sources.length>1 && <select aria-label="Request source" value={origin} onChange={e=>choose(e.target.value)}>
        {sources.map(id=><option key={id}>{id}</option>)}
      </select>}
      <input aria-label="Message" maxLength={240} value={message} onChange={e=>edit(e.target.value)}/>
      <button disabled={!origin||!message.trim()}>Publish</button>
    </form>
    {trace && hop && <div className={s.trace}>
      <button disabled={index===0} onClick={()=>move(index-1)}>Previous</button>
      <button onClick={()=>{if(index===last){seek(0);play(true)}else play(!playing)}}>
        {index===last?"Replay":playing?"Pause replay":"Play replay"}
      </button>
      <button disabled={index===last} onClick={()=>move(index+1)}>Next</button>
      <button onClick={()=>move(last)}>Show result</button>
      <span role="status" data-error={!!hop.failure}>{run?.key} · {index+1}/{last+1} · {hop.node} · {index!==last?hop.action:
        trace.result?.ok?"Accepted into storage":`Publish failed · ${hop.failure}. Check the connections, queue and online status.`} · {hop.ms} ms</span>
    </div>}
  </section>;
}

export const intake={
  challenge:notificationIntake,panel:Publish,valueLabel:"Message",experiments,
  starterPositions:{events:[0,100],router:[225,100],one:[460,12],two:[460,184],idle:[225,274],inbox:[695,100]} as Record<string,[number,number]>,
};
