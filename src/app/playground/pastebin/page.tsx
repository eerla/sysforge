"use client";
import {learning} from "./learning";

import {useEffect,useState} from "react";
import {Playground,type RequestPanelProps} from "@/components/simulator/Playground";
import {pastebin} from "@/simulation/pastebin";
import type {Trace} from "@/simulation/engine";
import s from "./paste.module.css";

const lessons=[
  {
    id:"save",title:"Save a paste",detail:"Unique IDs",
    predict:"Will two copies of the same text get the same ID?",
    steps:["Choose Starter. Write a short note and create it twice.","Select index on the canvas. Compare the records.","Choose the first ID and open it. Step through the read."],
    watch:"Each ID points to its own database row. The entire text lives there.",
    explanation:"Here the client assigns a fresh ID for every save. Insert rejects duplicate keys so an existing paste cannot be overwritten."
  },
  {
    id:"split",title:"Split storage",detail:"Keys and bodies",
    predict:"Can a database record alone recover the text?",
    steps:["Create a paste. Select files and step through the write.","Compare files with index. Open the paste and follow both reads.","Take files offline and open again. Bring it back online to recover."],
    watch:"The database stores a key. Object storage holds the text. Compare the read time with scenario 1.",
    explanation:"Separating large text keeps database records small but adds a read. Writes also span two systems. A failed database write can leave an object without a matching record."
  },
  {
    id:"expire",title:"Expire a paste",detail:"Cache lifetime",
    predict:"Can a cache with a 60 second lifetime serve a 10 second paste after it expires?",
    steps:["Create a 10 second paste. Open it twice.","Inspect hot on the canvas. Compare the two read paths and the time remaining.","Advance 10 seconds. Open the same ID again and inspect all three stores."],
    watch:"The first read fills the cache. The second skips both backing stores. After expiry even a warm cache must miss.",
    explanation:"Every copy shares the original deadline. A shorter cache lifetime can evict a copy early, but reading never extends the paste lifetime. Expired IDs return 404 just like unknown ones."
  }
];

function Desk({guided,awaitingDiagnosis,stage,sources,send,stats,revision,highlight,elapse,running,inspect}:RequestPanelProps & {stage:number}){
  const [text,write]=useState("Remember to bring the telescope.");
  const [keys,save]=useState<string[]>([]);
  const [key,pick]=useState("");
  const [source,choose]=useState("");
  const origin=sources.includes(source)?source:sources[0];
  const [bytes,size]=useState(guided && stage===2?52428800:100);
  const [seconds,ttl]=useState(10);
  const [last,setLast]=useState<{trace:Trace;revision:number;create:boolean}>();
  const [step,seek]=useState(0);
  const [playing,play]=useState(false);
  const trace=last?.revision===revision?last.trace:undefined;
  const hop=trace?.steps[step];
  const end=(trace?.steps.length??1)-1;
  const result=trace?.result;
  const missing=result?.ok===false && ["unknown-paste","expired"].includes(result.reason);
  const full=result?.ok===false && result.reason.endsWith("/storage-full");
  const status=full?"507 Insufficient Storage":missing?"404 Not Found":"503 Service Unavailable";
  const explanation=full?(guided?"The paste exceeds this store’s remaining space. Compare its size with the storage meter.":"This store is out of space. Try a smaller paste or use object storage for large bodies."):missing?"This ID has expired or is missing from the database.":result?.ok===false?
    guided && result.reason.endsWith("missing-object")?"The app could not reach a store for the body. Inspect the outgoing paths.":
    result.reason==="missing-body"?"The record points to a missing object. Check the files connection.":
    result.reason+" · Check connections, capacity and online status.":"";
  useEffect(()=>{
    if(!trace || !hop) return;
    highlight({...hop,step:step+1,total:end+1,previous:trace.steps[step-1]?.frame,
      status:hop.failure?status:undefined,explanation:hop.failure?explanation:undefined});
    if(playing && step<end){
      const timer=setTimeout(()=>seek(step+1),420);
      return ()=>clearTimeout(timer);
    }
  },[trace,hop,highlight,step,end,playing,status,explanation]);
  function request(create:boolean){
    const id=create?"p"+crypto.randomUUID().slice(0,8):key;
    const t=send(origin,create?{type:"create",key:id,value:text,bytes,ttlMs:seconds*1000}:{type:"open",key:id});
    if(create && t.result?.ok){save([id,...keys]);pick(id)}
    setLast({trace:t,revision,create});seek(0);play(true);
  }
  const records=key?inspect(key):[];
  return <section className={s.desk} aria-label="Paste editor">
    <div>
      <strong>{lessons[stage-1].title}</strong>
      {!guided && <p>{lessons[stage-1].steps[0]} {stage===3?"Open twice, advance time and try again.":lessons[stage-1].steps[1]}</p>}
      <textarea aria-label="Paste text" rows={3} maxLength={8192} value={text} onChange={e=>write(e.target.value)}/>
      <div className={s.row}>
        <label>Payload <select aria-label="Payload size" value={bytes} onChange={e=>size(Number(e.target.value))}>
          <option value={100}>100 B note</option><option value={51200}>50 KiB source</option>
          <option value={5242880}>5 MiB log</option><option value={52428800}>50 MiB dump</option>
        </select></label>
        {sources.length>1 && <select aria-label="Client" value={origin} onChange={e=>choose(e.target.value)}>{sources.map(id=><option key={id}>{id}</option>)}</select>}
        {stage===3 && <label>Expires in <select aria-label="Paste lifetime" value={seconds} onChange={e=>ttl(Number(e.target.value))}>{[5,10,30].map(n=><option key={n} value={n}>{n} s</option>)}</select></label>}
        <button disabled={awaitingDiagnosis||!origin||!text.trim()} onClick={()=>request(true)}>Create paste</button>
        <small>{text.length} / 8192 · Simulation only</small>
      </div>
    </div>
    <div>
      <div className={s.row}>
        <select aria-label="My paste IDs" value={key} disabled={!keys.length} onChange={e=>{pick(e.target.value);setLast(undefined);highlight(undefined)}}>
          {!keys.length && <option value="">No pastes yet</option>}
          {keys.map(id=><option key={id}>{id}</option>)}
        </select>
        <button disabled={awaitingDiagnosis||!key||!origin} onClick={()=>request(false)}>Open paste</button>
        {stage===3 && guided && <button disabled={running} onClick={()=>elapse(1000)}>Advance 1 s</button>}
        {stage===3 && <button disabled={running} onClick={()=>elapse(seconds*1000)}>Advance {seconds} s</button>}
      </div>
      <p>{(stats.elapsedMs/1000).toFixed(2)} s · {key?records.map(r=>r.id+(r.remainingMs===null?"":" ("+(r.remainingMs/1000).toFixed(2)+" s left)")).join(" · ")||"No live copies":"Choose Starter or wire a client to an app and its stores."}</p>
      {trace && hop && <><div className={s.row}>
        <button disabled={!step} onClick={()=>{play(false);seek(step-1)}}>Back</button>
        <button onClick={()=>{if(step===end)seek(0);play(step===end||!playing)}}>{step===end?"Replay":playing?"Pause replay":"Resume"}</button>
        <button disabled={step===end} onClick={()=>{play(false);seek(step+1)}}>Next</button>
        <small>{step+1}/{end+1} · {hop.node} · {hop.action}</small>
      </div>
      <p role="status" data-error={!result?.ok}>{result?.ok?last?.create?"201 Created · "+key:"200 OK":status+" · "+explanation} · {trace.elapsedMs} ms</p>
      {result?.ok && !last?.create && <pre>{result.value}</pre>}</>}
      {Object.entries(stats.metrics).map(([id,m])=>m.storage && <div className={s.meter} key={id}>
        <b>{id}</b><progress aria-label={id+" storage"} max={m.storage.capacityMiB*1048576} value={m.storage.bytes}/>
        <small>{m.storage.bytes<1048576?m.storage.bytes+" B":(m.storage.bytes/1048576).toFixed(2)+" MiB"} / {m.storage.capacityMiB} MiB · {m.storage.transferMiBps} MiB/s · {(m.storage.bytes*m.storage.costPerGiB/1073741824).toFixed(3)} credits</small>
      </div>)}
      <small>Payload simulates padding up to the chosen size.</small>
      <details><summary>Transfer rates and storage costs</summary><small>Transfer rates apply per operation. Illustrative monthly storage credits per GiB are 10 for database, 1 for objects and 25 for cache.</small></details>
      <br/><small>Run sends background traffic. Manual requests pause it. Switching scenarios clears pastes.</small>
    </div>
  </section>;
}

const steps=lessons.map((lesson,i)=>({
  title:lesson.title,detail:lesson.detail,profile:0,
  workspace:{
    challenge:pastebin(i===0?1:i===1?2:3),experiments:[lesson],
    panel:(props:RequestPanelProps)=><Desk {...props} stage={i+1}/>,
    starterPositions:{clients:[0,150],api:[240,150],index:[490,150],files:[490,300],hot:[490,0]} as Record<string,[number,number]>
  }
}));

export default function Page(){
  return <Playground architectureFirst course={learning} {...steps[0].workspace} progression={{steps,note:"Each scenario keeps its own layout."}}
    siblings={[{href:"/playground/web-crawler",label:"Web crawler"},{href:"/playground/url-shortener",label:"URL shortener"},{href:"/playground/notifications",label:"Notification system"},{href:"/playground/rate-limiter",label:"Rate limiter"}]}/>;
}
