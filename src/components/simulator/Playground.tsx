"use client";

import {WorkspaceDock,type Tool} from "./WorkspaceDock";
import ws from "./workspace.module.css";
import {Planning} from "../learning/Planning";
import {useHistory} from "../learning/history";
import {scenarioKey,draftKey,resolveVisit,workspaceUrl,type ResumePoint} from "../learning/resume";
import Link from "next/link";
import {topicForMission} from "../learning/firstJourney";
import {LearningBar} from "../learning/LearningBar";
import {initial,type Course,type Attempt} from "../learning/course";
import {diagnoseComponent,measure,identified,respondToTrial,diagnose,type Diagnosis} from "../learning/diagnosis";
import { useEffect, useEffectEvent, useRef, useState, type ComponentType } from "react";
import {
  ReactFlow, ReactFlowProvider, Background, Controls, Handle, MarkerType,
  Position, useReactFlow, NodeChangeset, type Node, type NodeProps,
} from "@xyflow/react";
import { Activity, Database, Server, Layers, Network, Play, Pause, RotateCcw, Plus, Trash2, ListOrdered, Cog, Info, BookOpen, X, Archive, Timer, Gauge } from "lucide-react";
import { createSimulation, type Hop, type Trace } from "@/simulation/engine";
import { components } from "@/simulation/components";
import type { Challenge, Instance, Kind, Settings, Request } from "@/simulation/types";
import s from "./playground.module.css";
import { IncidentLab } from "./IncidentLab";
import { ExperimentNotes, type Experiment } from "./ExperimentNotes";

type Engine = ReturnType<typeof createSimulation>;
type Stats = ReturnType<Engine["snapshot"]>;
type Box = Node<{failed?:boolean; copy?:string; active?:boolean; metric?:string; candidate?:boolean; spec:Instance; stats?:Stats["metrics"][string]}, "box">;
type Wire = [string,string];
type Design = { boxes: Box[]; wires: Wire[] };
// Layouts, including those saved by older versions, never restore sample data.
function layoutOnly(d:Design):Design {
  return {wires:d.wires,boxes:d.boxes.map(({data:{spec},position})=>
    box({id:spec.id,type:spec.type,config:spec.config},position.x,position.y))};
}
const icons = { scheduler:Timer, object:Archive, traffic:Activity, balancer:Network, app:Server, cache:Layers, database:Database,queue:ListOrdered,worker:Cog,limiter:Gauge };
const colors = { scheduler:"#f9ae80", object:"#8de1ef", traffic:"#58e2bc",balancer:"#f4bf70",app:"#9aacff",cache:"#c394ff",database:"#61caff",queue:"#ffc476",worker:"#baafff",limiter:"#f6a6c6" };
const fmt = (n:number)=>n.toLocaleString("en-US",{maximumFractionDigits:1});
function ComponentGuide({kind,available,instance,close}:{
  kind:Kind;available:Kind[];instance?:Instance;close:()=>void;
}){
  const dialog=useRef<HTMLDialogElement>(null);
  const {label,guide,defaults,outputs}=components[kind];
  const inputs=available.filter(k=>components[k].outputs.includes(kind));
  const targets=available.filter(k=>outputs.includes(k));
  const names=(kinds:Kind[])=>kinds.map(k=>components[k].label).join(" or ");
  useEffect(()=>{dialog.current?.showModal()},[]);
  return <dialog ref={dialog} className={s.guide} aria-labelledby="component-title" onClose={close}>
    <header>
      <div><small>Component guide</small><h2 id="component-title">{label}</h2></div>
      <button type="button" aria-label="Close component guide" onClick={()=>dialog.current?.close()}><X size={18}/></button>
    </header>
    <div className={s.guideBody}>
      <p>{guide.purpose}</p>
      <div className={s.connections} aria-label="Compatible connections in this challenge">
        {inputs.length>0 && <span>{names(inputs)} → </span>}<b>{label}</b>{targets.length>0 && <span> → {names(targets)}</span>}
      </div>
      <h3>Where you’ll see it</h3><p>{guide.example}</p>
      <h3>What happens without it?</h3><p>{guide.without}</p>
      <h3>How to scale it</h3><p>{guide.scaling}</p>
      <h3>Trade-offs</h3><p>{guide.tradeoff}</p>
      <div className={s.try}><b>Try it</b> {guide.experiment}</div>
      <h3>Settings · {instance?"Applied to "+instance.id:"Component defaults"}</h3>
      <dl>{(Object.keys(defaults) as (keyof Settings)[]).map(k=>{
        const field=guide.settings[k]!;
        const value=instance?.config?.[k]??defaults[k]!;
        return <div key={k}><dt>{field.label}<strong>{fmt(value)}</strong></dt><dd>{field.help}</dd></div>;
      })}</dl>
      <small>1,000 milliseconds (ms) = 1 simulated second. Scenarios can temporarily change effective rates.</small>
    </div>
  </dialog>;
}
const keyOf = (pair:Wire)=>JSON.stringify(pair);
function box(spec:Instance,x:number,y:number):Box {
  return {id:spec.id,type:"box",position:{x,y},data:{spec}};
}
function Card({data,selected}:NodeProps<Box>) {
  const {spec,stats:m}=data;
  const kind=spec.type, type=components[kind], Icon=icons[kind];
  const cap=m?.capacity ?? spec.config?.capacity ?? type.defaults.capacity;
  return <div className={s.card} data-candidate={data.candidate} data-failed={data.failed} data-active={data.active} data-selected={selected} data-down={m && !m.online}>
    {kind!=="traffic" && <Handle position={Position.Left} type="target"/>}
    <div><Icon color={colors[kind]} size={17}/><b>{spec.id}</b></div>
    <small>{type.label} · {fmt(cap)}/s</small>
    <div className={s.meter}><i style={{width:(m?.utilization??0)*100+"%",background:colors[kind]}}/></div>
    <small style={{color:m?.backlog?"#ffbc85":undefined}}>{data.metric??(m&&!m.online?"Offline":m?.broker?fmt(m.broker.queued)+" ready · "+fmt(m.broker.waiting)+" retrying":m?.backlog?fmt(m.backlog)+" queued":m?.received?fmt(m.finished)+" processed":"Idle")}</small>
    {data.copy!==undefined && <small className={s.copy} title={data.copy}>{data.copy}</small>}
    {m?.quota && !data.metric && <small>{fmt(m.quota.allowed)} allowed · {fmt(m.quota.denied)} limited</small>}
    {type.outputs.length>0 && <Handle position={Position.Right} type="source"/>}
  </div>;
}
const nodeTypes={box:Card};

type ReplayHop = Hop & { status?:string; explanation?:string; previous?:Hop["frame"]; step?:number; total?:number };

function StorageInspector({engine,id,hop,online,cache,valueLabel}:{
  valueLabel:string;
  engine:Engine; id:string; hop?:ReplayHop; online:boolean; cache:boolean;
}) {
  const [query,search]=useState("");
  const [page,setPage]=useState(0);
  const rows=engine.contents(id,hop?.frame);
  const before=hop?.previous?.stores.get(id);
  const time=hop?.frame?.time ?? 0;
  const changes:string[]=[];
  if(before && hop?.previous){
    const current=hop.frame?.stores.get(id);
    for(const [key,item] of before){
      if(item.expires<=hop.previous.time) continue;
      if(item.expires<=time) changes.push("Expired · "+key);
      else if(!current?.has(key)) changes.push(
        (cache && hop.node===id && hop.action==="stored" ? "Evicted" : "Removed")+" · "+key);
    }
    for(const row of rows){
      const old=before.get(row.key);
      if(!old || old.expires<=hop.previous.time) changes.push("Added · "+row.key);
      else if(old.value!==row.value) changes.push("Updated · "+row.key);
      else if(old.expires!==current?.get(row.key)?.expires) changes.push("TTL reset · "+row.key);
    }
  }
  const term=query.trim().toLowerCase();
  const matches=term?rows.filter(r=>r.key.toLowerCase().includes(term)||r.value.toLowerCase().includes(term)):rows;
  const focus=matches.findIndex(r=>r.key===hop?.key);
  if(focus>0) matches.unshift(...matches.splice(focus,1));
  const pages=Math.ceil(matches.length/5);
  const index=Math.max(0,Math.min(page,pages-1));
  return <section className={s.storage} aria-label={"Storage inspector for "+id}>
    <div className={s.row}><strong>Storage</strong><small>{rows.length} {rows.length===1?"record":"records"}</small></div>
    <small>{hop?.frame ? `Replay · ${hop.step}/${hop.total} · +${hop.ms} ms` : "Current contents"}{!online && " · Offline"}</small>
    {changes.length>0 && <div className={s.changes}>{changes.join(" · ")}</div>}
    {(rows.length>5 || query) && <input type="search" value={query} placeholder="Find key or value" aria-label="Find key or value"
      onChange={e=>{search(e.target.value);setPage(0)}}/>}
    {!matches.length && <small>{term?"No matching records":cache?"No unexpired entries":"No records stored"}</small>}
    <ul>{matches.slice(index*5,index*5+5).map(r=><li key={r.key} data-focus={r.key===hop?.key}>
      <div className={s.row}><small>Key</small><span className={s.origin} data-source={r.origin}>{r.origin}</span></div>
      <b>{r.key}</b>
      <small>{valueLabel}</small><span>{r.value}</span>
      <div className={s.expiry}><small>{cache?"TTL":"Expiry"}</small>
        <span>{r.remainingMs===null?"No expiry":`${(r.remainingMs/1000).toFixed(3)} s left`}</span>
      </div>
    </li>)}</ul>
    {pages>1 && <div className={s.row}>
      <button disabled={!index} onClick={()=>setPage(index-1)} aria-label="Previous records">←</button>
      <small>{index+1} / {pages}</small>
      <button disabled={index+1>=pages} onClick={()=>setPage(index+1)} aria-label="Next records">→</button>
    </div>}
  </section>;
}
export type RequestPanelProps = {
  awaitingDiagnosis?:boolean;
  guided?:boolean;
  stats:Stats;
  trafficKeys:Engine["trafficKeys"];
  profile:number;
  sources: string[];
  send: (source:string, request:Request)=>Trace;
  inspect: Engine["inspect"];
  copies: Engine["copies"];
  elapse: (ms:number)=>void;
  highlight: (hop?:ReplayHop)=>void;
  revision: number;
  running: boolean;
};
type Workspace={
  challenge:Challenge; panel?:ComponentType<RequestPanelProps>; experiments:Experiment[];
  valueLabel?:string; starterPositions?:Record<string,[number,number]>;
};
type Props=Workspace & {
  architectureFirst?:boolean;
  course?:Course;
  resilience?:boolean; siblings:{href:string;label:string}[];
  progression?:{note:string;steps:{title:string;detail:string;profile:number;workspace?:Workspace}[]};
};
export function Playground(props:Props) {
  return <ReactFlowProvider><Editor {...props}/></ReactFlowProvider>;
}

function Editor(props:Props) {
  const {resilience,siblings,progression,course}=props;
  const studio=props.architectureFirst;
  const [drawer,setDrawer]=useState<Tool>();
  const [guided,setGuided]=useState(!!course);
  const [lesson,choose]=useState(0);
  const [progress,update]=useState(initial);
  const {records,unavailable}=useHistory(course?.id,progress.done);
  const earned=course?.missions.filter(m=>records[course.id]?.includes(m.id)).map(m=>m.id)??[];
  const [requests,reveal]=useState(false);
  function selectMission(i:number){
    if(progression){switchStep(i);return}
    if(i!==lesson){
      if(course?.missions[i].exercise) run(false);
      update(old=>({...old,diagnosis:undefined}));
    }
    if(studio && i!==lesson)setDrawer(undefined);
    choose(i);
    reveal(false);
  }
  const [step,setStep]=useState(0);
  const mission=progression?step:lesson;
  const active=guided?course?.missions[mission]:undefined;
  const exercise=active?.exercise;
  const diagnosis=progress.diagnosis;
  const trial=active?.trial;
  const diagnosing=!!(studio && diagnosis && (trial?diagnosis.evidence && !identified(diagnosis,trial):
    exercise && diagnosis.incident && diagnosis.answer!==diagnosis.incident.id));
  const blocked=trial?(!diagnosis || (!!diagnosis.evidence && !identified(diagnosis,trial))):
    !!exercise && (!diagnosis || (!!diagnosis.incident && diagnosis.answer!==diagnosis.incident.id));
  const workspace=progression?.steps[step]?.workspace??props;
  const {challenge:c,panel:Panel,valueLabel,experiments}=workspace;
  const drafts=useRef(new Map<string,Design>());
  const canvas=useRef<HTMLDivElement>(null);
  const [hop,highlight]=useState<ReplayHop>();
  const [session,restart]=useState(0);
  const flow=useReactFlow<Box>();
  const storage="sysforge.playground."+c.id;
  const [design,setDesign]=useState<Design>({boxes:[],wires:[]});
  const {boxes,wires}=design;
  const [engine,setEngine]=useState(()=>createSimulation({...c,nodes:[],edges:[]},components));
  const [stats,show]=useState(()=>engine.snapshot());
  const [moving,animate]=useState<string[]>([]);
  const [running,run]=useState(false);
  const [profile,setProfile]=useState(0);
  const [firstJourney,setFirstJourney]=useState(false);
  const [ready,setReady]=useState(false);
  const [manual,setManual]=useState("");
  const [draftError,setDraftError]=useState(false);
  const [undo,setUndo]=useState<Design>();
  const signature=studio?JSON.stringify(layoutOnly(design)):"";
  const dirty=studio && signature!==manual && (!!manual || boxes.length>0);
  const schedule=profile===0?c.schedule:c.workloads?.[profile-1]?.schedule;
  const finished=!!schedule && stats.elapsedMs>=schedule.endMs;
  const description=c.workloads?.[profile-1]?.description ?? c.description;
  const [chosen,pick]=useState("");
  const [guide,setGuide]=useState<{kind:Kind;instance?:Instance}>();
  const [message,say]=useState("");
  const [serial,number]=useState(1);
  const [revision,revise]=useState(0);
  const current=boxes.find(b=>b.id===chosen)?.data.spec;
  const metrics=stats.metrics[chosen];
  const hasSource=boxes.some(b=>b.data.spec.type==="traffic");
  const graph=(d:Design)=>({nodes:d.boxes.map(b=>b.data.spec),edges:d.wires});
  const kinds=guided && course && !progression ? c.available.filter(kind=>course.missions.slice(0,mission+1).some(m=>m.add?.includes(kind)) || boxes.some(b=>b.data.spec.type===kind)) : c.available;
  function observe(d:Design,snapshot:Stats,event?:Attempt,reset=false,stage=mission,tick=false,retry=false){
    if(!course) return;
    const context={...graph(d),stats:snapshot,stage,guided,tick};
    update(old=>{
      if(reset && progression){
        const done=stage===mission?old.done.filter(id=>id!==course.missions[stage].id):old.done;
        const attempt=retry && trial?old.diagnosis:undefined;
        return course.observe({done,facts:{},diagnosis:attempt?.recovered?
          {...attempt,recovered:false,passed:false,latest:attempt.evidence}:attempt},context,event);
      }
      const next=course.observe(reset?initial():old,context,event);
      const d=next.diagnosis;
      if(!exercise || !d || d.recovered) return next;
      if(d.incident && !snapshot.metrics[d.incident.id]) return {...next,diagnosis:undefined};
      return {...next,diagnosis:{...d,stableMs:0,sample:undefined}};
    });
  }
  const onTick=useEffectEvent((next:Stats)=>{
    if(!course || !active || !exercise || !diagnosis || diagnosis.recovered) return observe(design,next,undefined,false,mission,true);
    const context={...graph(design),stats:next,stage:mission};
    const measured=measure(course.observe(progress,context),context,active.id,exercise);
    if((!diagnosis.incident && measured.diagnosis?.incident) || measured.diagnosis?.recovered){
      run(false);
      if(studio) setDrawer(undefined);
    }
    update(measured);
  });
  function fit(items:Box[]) {
    if(!items.length) {
      void flow.setViewport({x:0,y:0,zoom:1});
      return;
    }
    const xs=items.map(b=>b.position.x), ys=items.map(b=>b.position.y);
    const x=Math.min(...xs), y=Math.min(...ys);
    void flow.fitBounds({x:x-15,y:y-5,width:Math.max(...xs)-x+204,height:Math.max(...ys)-y+(studio?142:110)},{padding:0.1});
  }
  const narrow=()=>window.matchMedia("(max-width:700px)").matches;

  useEffect(()=>{
    if(!running) return;
    let previous=engine.snapshot();
    const timer=setInterval(()=>{
      const next=engine.advance(schedule?Math.min(100,schedule.endMs-previous.elapsedMs):100);
      if(schedule && next.elapsedMs>=schedule.endMs) run(false);
      animate(Object.keys(next.paths).filter(k=>next.paths[k]>(previous.paths[k]??0)));
      onTick(next);
      previous=next;
      show(next);
    },100);
    return ()=>clearInterval(timer);
  },[running,engine,schedule]);

  function change(d:Design,replace=false,nextProfile=profile,challenge=c,stage=mission,retry=false) {
    try {
      if(replace){
        const fresh=createSimulation({...challenge,...graph(d)},components);
        fresh.setWorkload(nextProfile);
        setProfile(nextProfile);
        restart(s=>s+1); setEngine(fresh);
        const snapshot=fresh.snapshot();
        show(snapshot); observe(d,snapshot,undefined,true,stage,false,retry); run(false); pick(""); fit(d.boxes);
      } else {const next=engine.edit(graph(d));show(next);observe(d,next)}
      highlight(undefined); setDesign(d); say(""); animate([]); revise(r=>r+1);
      if(studio) setUndo(undefined);
      if(!d.boxes.some(b=>b.data.spec.type==="traffic")) run(false);
      return true;
    } catch(e) {
      say(e instanceof Error?e.message:"Unsupported design");
      return false;
    }
  }
  function add(kind:Kind,point?:{x:number;y:number}) {
    if(!c.available.includes(kind)) return;
    let i=serial;
    while(boxes.some(b=>b.id===kind+i)) i++;
    number(i+1);
    const id=kind+i;
    const column={scheduler:3,object:3,traffic:0,balancer:1,app:2,cache:3,database:3,queue:3,worker:4,limiter:3}[kind];
    let y=kind==="database"?205:65;
    let x=column*218+28;
    if(narrow()){
      x=boxes.length%2?145:32;
      y=boxes.length*132+32;
    }
    while(boxes.some(b=>Math.abs(b.position.x-x)<185 && Math.abs(b.position.y-y)<108)) y+=130;
    const b=box({id,type:kind},point?point.x-87:x,point?point.y-45:y);
    if(change({...design,boxes:[...boxes,b]})){pick(id);if(!point)fit([...boxes,b])}
  }
  function connect(from:string,to:string) {
    if(change({...design,wires:[...wires,[from,to]]})) pick(from);
  }
  function remove(id:string) {
    if(change({boxes:boxes.filter(b=>b.id!==id),wires:wires.filter(w=>!w.includes(id))}))pick("");
  }
  function validateLayout(d:Design){
    if(!d.boxes.every(b=>b.id===b.data.spec.id && Number.isFinite(b.position.x) && Number.isFinite(b.position.y))) throw Error();
    return layoutOnly(d);
  }
  function readLayout(key:string) {
    const raw=localStorage.getItem(key);
    if(raw) return validateLayout(JSON.parse(raw));
  }
  function save(){
    try{
      const raw=JSON.stringify(layoutOnly(design));
      localStorage.setItem(storage,raw);
      if(studio) setManual(raw);
      say("Layout saved locally. Load starts with empty storage.");
    }catch{say("Storage unavailable.")}
  }
  function replaceLayout(layout:Design){
    if(!change(layout,true)) return;
    if(progression) reveal(true);
    if(studio){
      setUndo(boxes.length?layoutOnly(design):undefined);
      say("Layout replaced. Live records cleared.");
    }
  }
  function load() {
    try {
      const saved=readLayout(storage);
      if(!saved) return say("Save a layout first.");
      if(studio) setManual(JSON.stringify(saved));
      replaceLayout(saved);
    } catch {say("Unable to open saved layout.")}
  }
  const edges=wires.map(w=>{
    const forward=hop?.from===w[0] && hop.node===w[1];
    const backward=hop?.from===w[1] && hop.node===w[0];
    const traced=forward||backward;
    const accent=hop?.failure?"#ff6578":"#ffd07a";
    return {
    id:keyOf(w),source:w[0],target:w[1],animated:traced||(running&&moving.includes(keyOf(w))),
    markerEnd:backward?undefined:{type:MarkerType.ArrowClosed,color:traced?accent:"#82b3e8"},
    markerStart:backward?{type:MarkerType.ArrowClosed,color:accent}:undefined,
    style:{stroke:traced?accent:running&&moving.includes(keyOf(w))?"#64efcd":"#82a6da",strokeWidth:traced?4:2.5,animationDirection:backward?"reverse":"normal"} as const,
  };});
  const serviceErrors=stats.failures-(stats.checks?stats.reasons["rate-limited"]??0:0);
  const failures=Object.entries(stats.reasons).filter(([key])=>!stats.checks || key!=="rate-limited");
  const context={...graph(design),stats,stage:mission};
  const coach=studio && guided?course?.coach:undefined;
  const insight=current && coach?.(context,current,progress);
  const inspector=useRef<HTMLElement>(null);
  function respond(d:Diagnosis){
    const selected=trial?d.selectedNode:d.answer;
    if(diagnosing && selected){
      pick(selected);
      setDrawer(undefined);
      inspector.current?.scrollTo({top:0});
    }
    update(old=>trial && active?respondToTrial(old,active.id,trial,d):{...old,diagnosis:d});
  }
  const frame=boxes.map(b=>{
    const copy=hop?.storage?.find(r=>r.id===b.id);
    return {...b,selected:b.id===chosen,data:{...b.data,candidate:diagnosing,metric:coach?.(context,b.data.spec,progress).metric,active:hop?.node===b.id,failed:!!hop?.failure && hop.node===b.id,stats:stats.metrics[b.id],
      copy:copy ? copy.value??"Empty" : undefined}};
  });
  const selectedType=current && components[current.type];
  const targets=boxes.filter(b=>selectedType?.outputs.includes(b.data.spec.type) &&
    !wires.some(([a,z])=>a===chosen&&z===b.id));
  function starter({challenge,starterPositions}:Workspace):Design{
    return {boxes:challenge.nodes.map((n,i)=>{
      const [x,y]=starterPositions?.[n.id]??[25+245*i,125];
      return narrow()?box(n,i%2?145:32,32+132*i):box(n,x,y);
    }),wires:challenge.edges};
  }
  function guidedStarter(space:Workspace,index:number,inGuide=guided){
    const layout=starter(space);
    const wire=inGuide && course?.missions[index].trial?.disconnect;
    if(wire) layout.wires=layout.wires.filter(([a,b])=>a!==wire[0]||b!==wire[1]);
    return layout;
  }
  function switchStep(index:number,initialGuide?:boolean){
    const opening=initialGuide!==undefined;
    if(!progression || running || (!opening && index===step)) return;
    const target=progression.steps[index];
    const next=target.workspace??props;
    const id=next.challenge.id;
    if(!opening) drafts.current.set(c.id,design);
    let layout=drafts.current.get(id);
    let saved="";
    if(studio && course){
      try{
        const manualLayout=readLayout("sysforge.playground."+id);
        if(manualLayout) saved=JSON.stringify(manualLayout);
      }catch{say("Could not read the saved layout.")}
      try{layout??=readLayout(scenarioKey(course.id,id))}catch{ /* Ignore invalid drafts. */ }
    }
    const fallback=opening && !index?{boxes:[],wires:[]}:guidedStarter(next,index,initialGuide??guided);
    const apply=(d:Design)=>change(d,true,target.profile,next.challenge,index);
    const restored=layout && apply(layout);
    if(!restored && !apply(fallback)) return;
    setStep(index);
    reveal(true);
    setDrawer(undefined);
    setManual(saved);
    if(restored) say("Resumed local draft. Live records and simulation results start empty.");
  }
  // Checkpoints contain only wiring and settings. Never overwrite the manual Save slot.
  const milestones=progress.done.join(",");
  const checkpoint=useEffectEvent(()=>{
    if(!course || progression || !milestones) return;
    try{
      const key=storage+".checkpoint";
      const record=layoutOnly(design);
      const previous=JSON.parse(localStorage.getItem(key+".score")??"0");
      if(progress.done.length>=previous || progress.done.some(id=>!earned.includes(id))){
        localStorage.setItem(key,JSON.stringify(record));
        localStorage.setItem(key+".score",String(progress.done.length));
      }
    }catch{ /* Progress is saved independently of layout availability. */ }
  });
  useEffect(()=>{checkpoint()},[milestones]);
  const opened=useRef(false);
  const persist=useEffectEvent((raw:string,point:ResumePoint)=>{
    try{
      if(progression && course){
        localStorage.setItem(scenarioKey(course.id,c.id),raw);
        localStorage.setItem(draftKey(course.id),JSON.stringify({...point,hasNodes:boxes.length>0}));
      }else localStorage.setItem(draftKey(c.id),JSON.stringify({...point,layout:JSON.parse(raw)}));
      if(draftError) queueMicrotask(()=>setDraftError(false));
    }catch{if(!draftError) queueMicrotask(()=>setDraftError(true))}
    const url=new URL(window.location.href);
    const next=workspaceUrl(url,point);
    if(next!==url.pathname+url.search+url.hash) window.history.replaceState(null,"",next);
  });
  const missionId=course?.missions[mission].id;
  useEffect(()=>{
    if(studio && ready && missionId) persist(signature,{mission:missionId,guided,profile});
  },[studio,ready,signature,missionId,guided,profile]);
  const openFromPath=useEffectEvent(()=>{
    if(!course || opened.current) return;
    opened.current=true;
    const params=new URLSearchParams(window.location.search);
    setFirstJourney(course.id==="url-shortener" && params.get("journey")==="first");
    if(studio){
      if(progression){
        let saved:ResumePoint|undefined;
        try{saved=JSON.parse(localStorage.getItem(draftKey(course.id))??"null")}catch{ /* Start at the first mission. */ }
        const visit=resolveVisit(params,course.missions.map(m=>m.id),saved);
        setGuided(visit.guided);
        switchStep(visit.index,visit.guided);
        setReady(true);
        return;
      }
      let draft:(ResumePoint & {layout:Design})|undefined;
      try{
        const saved=readLayout(storage);
        if(saved) setManual(JSON.stringify(saved));
      }catch{say("Could not read the saved layout.")}
      try{
        const raw=localStorage.getItem(draftKey(c.id));
        if(raw){
          const item=JSON.parse(raw);
          draft={...item,layout:validateLayout(item.layout)};
        }
      }catch{say("Could not read this draft. Load a saved layout or choose Starter.")}
      const visit=resolveVisit(params,course.missions.map(m=>m.id),draft);
      choose(visit.index);
      setGuided(visit.guided);
      const workload=Number.isInteger(visit.profile) && visit.profile>0 && c.workloads?.[visit.profile-1]?visit.profile:0;
      let restored=false;
      if(draft){
        restored=change(draft.layout,true,workload,c,visit.index);
        if(restored) say("Resumed local draft. Live records and simulation results start empty.");
      }
      if(!restored && visit.index>0){
        try{
          const saved=readLayout(storage+".checkpoint");
          if(saved) restored=change(saved,true,0,c,visit.index);
        }catch{ /* Use Starter for an invalid checkpoint. */ }
        if(!restored) change(starter(workspace),true,0,c,visit.index);
        say((restored?"Restored your wiring. ":"Loaded Starter. ")+"Live records start empty.");
      }
      setReady(true);
      return;
    }
    if(params.get("mode")==="sandbox") setGuided(false);
    const target=course.missions.findIndex(m=>m.id===params.get("mission"));
    if(target>0){
      selectMission(target);
      if(!progression) {
        let restored=false;
        try{
          const saved=readLayout(storage+".checkpoint");
          if(saved) restored=change(saved,true);
        }catch{ /* Fall back to the starter if the saved graph is invalid. */ }
        if(!restored) change(starter(workspace),true);
        say((restored?"Restored your wiring. ":"Loaded Starter. ")+"Create a new link for this run.");
        reveal(true);
      }
    }
  });
  useEffect(()=>{
    // The flow viewport must be measured before fitting a resumed architecture.
    const frame=requestAnimationFrame(()=>openFromPath());
    return ()=>cancelAnimationFrame(frame);
  },[]);
  const fitWorkspace=useEffectEvent(()=>fit(boxes));
  useEffect(()=>{
    const element=canvas.current;
    if(!studio || !element) return;
    let frame=0;
    const observer=new ResizeObserver(()=>{
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>fitWorkspace());
    });
    observer.observe(element);
    return ()=>{observer.disconnect();cancelAnimationFrame(frame)};
  },[studio]);
  const topic=course && missionId && topicForMission(course.id,missionId);
  const title=props.challenge.name.replace(/^Design a /,"");
  const path=[c.nodes[0]];
  for(const n of path){
    const next=c.nodes.find(v=>v.id===c.edges.find(([from])=>from===n.id)?.[1]);
    if(!next || path.includes(next)) break;
    path.push(next);
  }
  const replayStatus=hop && <>{hop.from ? hop.from+" → " : ""}{hop.node} · {hop.failure ? hop.status ?? "Request failed" : ((hop.kind==="object" || hop.kind==="cache" || hop.kind==="database" ? hop.kind+" " : "")+hop.action)} · {hop.ms} ms{hop.explanation && <div>{hop.explanation}</div>}</>;
  const controls=<>
        <button onClick={()=>change(design,true)} title="Keep layout and reset simulation"><RotateCcw size={14}/> Reset run</button>
        <button className={s.run} disabled={!hasSource || (blocked&&!running)} onClick={()=>{
          if(progression&&!running) reveal(true);
          if(finished){if(change(design,true,profile,c,mission,true)) run(true);return}
          highlight(undefined);say("");revise(r=>r+1);run(!running)
        }}>{running?<Pause size={15}/>:<Play size={15}/>}{running?"Pause":finished?"Run again":"Run"}</button>
  </>;
  const planning=(
    <Planning drawer={studio?(drawer==="compare"||drawer==="estimate"?drawer:"closed"):undefined} key={c.id+":"+profile} challenge={c} profile={profile} running={running}
      layout={{...graph(design),offline:boxes.filter(b=>stats.metrics[b.id]?.online===false).map(b=>b.id)}}
      apply={rate=>change({...design,boxes:boxes.map(b=>{
        const spec=b.data.spec;
        return spec.type==="traffic"?{...b,data:{spec:{...spec,config:{...spec.config,capacity:rate}}}}:b;
      })})}/>
  );
  const help=<>
    {guided && !progression && <small>Sandbox includes every component, experiment notes and resilience tests. Switching modes keeps your links. Starter, Blank, Load and Reset run start a new run and clear live records. Earned missions stay saved.</small>}
    <details><summary>How this run works</summary>
      {!trial && description} {c.requestTypes.join(" / ")}. Measurements accumulate since reset. Throughput counts successful requests per simulated second. p95 covers successful requests only. Moving a node leaves traffic unchanged. Removing a node fails interrupted work. {c.available.includes("cache") && "Cache TTL changes affect new writes."} Saving stores only the layout, connections and settings. Blank, Starter and Load replace this run.
    </details>
  </>;
  const panels=<>
    <div hidden={studio?drawer!=="notes":guided}><ExperimentNotes id={c.id} experiments={experiments} siblings={siblings}
      scenarioIndex={schedule?profile:progression && experiments.length===1?0:undefined} scenarioNumber={progression?step+1:undefined}/></div>
    <div hidden={studio?drawer!=="requests":guided&&!requests}>{Panel && <Panel guided={guided} awaitingDiagnosis={blocked} key={session} sources={boxes.filter(b=>b.data.spec.type==="traffic").map(b=>b.id)}
      stats={stats}
      trafficKeys={engine.trafficKeys} profile={profile} copies={engine.copies} elapse={ms=>{
        run(false); highlight(undefined); const next=engine.advance(ms,false); show(next); observe(design,next); revise(r=>r+1);
      }}
      running={running} inspect={engine.inspect} highlight={highlight} revision={revision}
      send={(source,request)=>{
        run(false); animate([]); say("");
        const trace=engine.send(source,request);
        if(!studio && !schedule && !trial) requestAnimationFrame(()=>canvas.current?.scrollIntoView({block:"center"}));
        const snapshot=engine.snapshot();
        show(snapshot);
        observe(design,snapshot,{trace,request});
        return trace;
      }}/>}
    </div><div hidden={studio?drawer!=="tests":guided}>{resilience && <IncidentLab challenge={{...c,...graph(design)}} live={engine} profile={profile} running={running}/>}</div>
    <div hidden={studio && drawer!=="metrics"}>
    <div className={s.strip}>
      {[["Simulated time",fmt(stats.elapsedMs/1000)+" s"],[schedule?"Accepted / sec":"Throughput",fmt(stats.throughput)+"/s"],[schedule?"p95 acceptance":"p95 latency",stats.p95Ms===null?"—":stats.p95Ms+" ms"],[schedule?"Accepted":"Succeeded",fmt(stats.successes)],[schedule?"Awaiting acceptance":"Pending",fmt(stats.pending)],[stats.checks?"Service errors":schedule?"Rejected":"Failed",fmt(serviceErrors)]].map(([name,n])=><div key={name}><small>{name}</small><strong>{n}</strong></div>)}
    </div>
    {studio && help}
    </div>
  </>;
  return <div className={studio?s.page+" "+ws.studio:s.page} data-studio={studio}>
    {guide && <ComponentGuide {...guide} available={c.available} close={()=>setGuide(undefined)}/>}
    <div className={s.header}>
      <div><h1>{topic && <Link href={"/practice/path#level-"+topic[0]} className="text-xs text-indigo-300">← Level {topic[0]}</Link>}{title}</h1></div>
      <div className={s.tools}>
        {c.workloads && !c.schedule && <select className={s.profile} aria-label="Load workload" value={profile} onChange={e=>{
          const i=Number(e.target.value);
          engine.setWorkload(i); setProfile(i);
          say(c.workloads?.[i-1]?.description??c.description);
        }}>
          <option value={0}>Default load</option>
          {c.workloads.map((w,i)=><option key={w.name} value={i+1}>{w.name}</option>)}
        </select>}
        <button title="Replace the current run with the sample architecture" onClick={()=>replaceLayout(guidedStarter(workspace,mission))}>Starter</button>
        <button onClick={()=>replaceLayout({boxes:[],wires:[]})}>Blank</button>
        {studio && ready && <small className={ws.saveState} title="Applied changes resume automatically on this browser. Save keeps a separate layout. Live records reset on reload.">
          {draftError?"Draft unavailable":dirty?(manual?"Draft · differs from save":"Draft autosaved"):manual?"Layout saved":"Local draft"}
        </small>}
        <button onClick={save} title="Save a separate copy of the layout and applied settings">Save</button>
        <button onClick={load} disabled={studio && !manual} title="Restore the manual save and clear live records">Load</button>
        {studio && undo && <button onClick={()=>{if(change(undo,true)){setUndo(undefined);say("Previous layout restored. Live records start empty.")}}}>Undo layout</button>}
        {!studio && controls}
      </div>
    </div>
    {course && <LearningBar firstJourney={firstJourney} compact={studio} expandGuide={studio && drawer && !diagnosing?()=>setDrawer(undefined):undefined}
      earned={earned} unavailable={unavailable} course={course} guided={guided} toggle={value=>{
      if(value!==guided && (course.missions[mission].exercise || course.missions[mission].trial)){
        run(false);
        update(old=>({...old,diagnosis:old.diagnosis?.recovered?old.diagnosis:undefined}));
      }
      if(value && (drawer==="tests" || drawer==="notes"))setDrawer(undefined);
      setGuided(value);
    }} index={mission}
      controls={{context,running,respond,direct:studio}}
      choose={selectMission} locked={!!progression&&running} progress={progress} advice={course.advise({...graph(design),stats,stage:mission})}
      requests={studio?drawer==="requests":requests} showRequests={()=>studio?setDrawer("requests"):reveal(!requests)}/>}
    {!studio && planning}
    {progression && guided && <small>{running?"Pause to change missions. ":""}Switching missions resets simulated data. {progression.note} Reset run clears live data. Earned missions stay saved.</small>}
    {progression && !guided && <section aria-label="Scenarios">
      <div className={s.steps}>
        {progression.steps.map(({title,detail},i)=><button key={title} aria-pressed={i===step}
          disabled={running} onClick={()=>switchStep(i)}>
          <span>{String(i+1).padStart(2,"0")}</span><span>{title}<small>{detail}</small></span>
        </button>)}
      </div>
      <small>{running?"Pause to switch scenarios. ":""}Switching resets the run. {progression.note}</small>
    </section>}
    {!studio && panels}
    <div className={s.work}>
      <aside className={s.palette}><h2>Components</h2>
        {kinds.map(kind=>{
          const Icon=icons[kind];
          return <div className={s.paletteItem} key={kind}>
          <button draggable onDragStart={e=>e.dataTransfer.setData("application/sysforge",kind)} onClick={()=>add(kind)}>
            <Icon size={18} color={colors[kind]}/>{components[kind].label}<Plus size={13}/>
          </button>
          <button className={s.info} aria-haspopup="dialog" aria-label={"Guide to "+components[kind].label}
            title={"Learn about "+components[kind].label} onClick={()=>setGuide({kind})}><Info size={16}/></button>
          </div>;
        })}
        <small>Drag or tap to add. Use ⓘ for a guide. Wire green to blue, or use Connect to in the inspector.</small>
      </aside>
      <div ref={canvas} className={s.canvas} onDragOver={e=>e.preventDefault()} onDrop={e=>{
        e.preventDefault();
        add(e.dataTransfer.getData("application/sysforge") as Kind,flow.screenToFlowPosition({x:e.clientX,y:e.clientY}));
      }}>
        {!studio && hop && <div className={s.badge} data-error={!!hop.failure} role="status">{replayStatus}</div>}
        <ReactFlow<Box> nodes={frame}
          edges={edges} nodeTypes={nodeTypes} connectionRadius={28} minZoom={0.15} maxZoom={1.6} deleteKeyCode={null}
          onNodesChange={changes=>{
            const edits=changes.toArray().filter(v=>v.type==="position"||v.type==="dimensions");
            if(edits.length)setDesign(d=>({...d,boxes:new NodeChangeset<Box>(edits).applyTo(d.boxes)}));
          }}
          onConnect={edge=>connect(edge.source,edge.target)}
          onNodeClick={(_,n)=>{
            if(diagnosing && diagnosis) respond(trial?diagnoseComponent(diagnosis,trial,n.data.spec):diagnose(diagnosis,n.id));
            else {pick(n.id);if(studio) inspector.current?.scrollTo({top:0})}
          }} onPaneClick={()=>pick("")}
          onEdgeClick={(_,edge)=>pick(edge.source)}>
          <Background gap={19} color="#334464"/><Controls showInteractive={false}/>
        </ReactFlow>
        {!boxes.length && <div className={s.empty}><Network size={37}/><h3>Build your first request path</h3>
          <p>{guided?"Add components, then connect green outputs to blue inputs.":path.map(n=>components[n.type].label).join(" → ")}</p>
          <small>Start with the traffic generator or load Starter.</small></div>}
      </div>
      <aside ref={inspector} className={s.inspector}><h2>Inspector</h2>
        {!!boxes.length && <select aria-label="Inspect component" value={chosen} onChange={e=>pick(e.target.value)}>
          <option value="">Choose component</option>
          {boxes.map(b=><option key={b.id}>{b.id}</option>)}
        </select>}
        {current && selectedType ? <>
          <div className={s.row}><b>{chosen}</b><button onClick={()=>remove(chosen)} aria-label={"Remove "+chosen}><Trash2 size={15}/></button></div>
          {insight && <div className={ws.insight}><strong>{insight.metric}</strong><p>{insight.tip}</p></div>}
          <button aria-haspopup="dialog" onClick={()=>setGuide({kind:current.type,instance:current})}>
            <BookOpen size={16}/>Component guide
          </button>
          {metrics.quota && <section className={s.storage} aria-label="Quota inspector">
            <strong>{fmt(metrics.quota.allowed)} allowed · {fmt(metrics.quota.denied)} limited</strong>
            {metrics.quota.last && <small>Last check · {metrics.quota.last.key} at {fmt(metrics.quota.last.ms)} ms · {metrics.quota.last.remaining} left</small>}
            <small>Changing the limit, window or bucket starts fresh allowances. Bucket size applies only to token mode.</small>
          </section>}
          {metrics.broker && <section className={s.storage} aria-label="Queue inspector">
            <strong>{fmt(metrics.broker.queued)} ready · {fmt(metrics.broker.active)} leased</strong>
            <small>Next · {metrics.broker.front??"Empty"}</small>
            <small>Peak depth {fmt(metrics.broker.peak)} · Waiting to retry {fmt(metrics.broker.waiting)}</small>
            <small>Oldest outstanding · {fmt(metrics.broker.oldestMs)} ms</small>
            <small>Delivered {fmt(metrics.broker.delivered)} · Dead letters {fmt(metrics.broker.dead)}</small>
          </section>}
          {current.type==="worker"&&<small>Effective rate {fmt(metrics.capacity)}/s · {metrics.inFlight} processing · {metrics.queued} prefetched</small>}
          {!exercise && (current.type==="object" || current.type==="database" || current.type==="cache") &&
            <StorageInspector key={"storage:"+chosen+":"+session} id={chosen} engine={engine} hop={hop} online={metrics.online} cache={current.type==="cache"} valueLabel={valueLabel??"Value"}/>}
          <form key={chosen+":"+revision} onSubmit={e=>{
            e.preventDefault();
            const config=Object.fromEntries([...new FormData(e.currentTarget)].map(([k,v])=>[k,Number(v)]));
            change({...design,boxes:boxes.map(b=>b.id!==chosen?b:{...b,data:{spec:{...current,config}}})});
          }}>
            {(Object.keys(selectedType.defaults) as (keyof Settings)[]).map(k=><label key={k}>
              {selectedType.guide.settings[k]!.label}
              <input type="number" name={k} required min={k==="queueLimit"||k==="capacity"?0:1}
                max={k==="capacity"?20000:k==="ttlMs"?86400000:100000}
                defaultValue={current.config?.[k]??selectedType.defaults[k]}/>
            </label>)}
            <div className={s.row}><button>Apply</button><button type="button" disabled={metrics.forcedDown} onClick={()=>{engine.setOnline(chosen,!metrics.online);highlight(undefined);revise(r=>r+1);show(engine.snapshot())}}>{metrics.forcedDown?"Outage":metrics.online?"Take offline":"Bring online"}</button></div>
          </form>
          {exercise && (current.type==="object" || current.type==="database" || current.type==="cache") &&
            <StorageInspector key={"storage:"+chosen+":"+session} id={chosen} engine={engine} hop={hop} online={metrics.online} cache={current.type==="cache"} valueLabel={valueLabel??"Value"}/>}
          {selectedType.outputs.length>0 && <label>Connect to
            <select value="" onChange={e=>connect(chosen,e.target.value)}>
              <option value="" disabled>{targets.length?"Choose target":"Add a target"}</option>
              {targets.map(b=><option key={b.id}>{b.id}</option>)}
            </select></label>}
          {wires.filter(w=>w.includes(chosen)).map(w=><button key={keyOf(w)} onClick={()=>change({...design,wires:wires.filter(v=>v!==w)})}> {w.join(" → ")} ×</button>)}
          <small>Utilization {fmt(metrics.utilization*100)}% · Peak queue {fmt(metrics.peakQueue)} · Rejected {fmt(metrics.rejected)}</small>
          {current.type==="cache"&&<small>{metrics.hits} hits · {metrics.misses} misses · {metrics.evictions} evictions</small>}
        </> : <>
          {!studio && <><h3>{c.name}</h3><p>{guided && course?course.missions[mission].goal:description}</p></>}
          <small>Choose a component to set capacity, wire connections or simulate an outage.</small>
          {studio && guided?<small>{course?.panelLabel?"Open "+course.panelLabel+" below to inspect this scenario. Select a component here to see its metrics.":"Open Requests below to try a single action. Run sends background traffic."}</small>:guided?<small>{progression?"Choose Starter for the sample layout. Hide the panel to focus on wiring. Sandbox includes experiment notes.":"Choose Requests to send one action, or Run to generate traffic. Switch to Sandbox for the original experiments and resilience tests."}</small>:<><h3>Run target</h3>
          <p>{schedule?"Check the scenario goal above and compare the result after each change.":
            <>{c.goals.successFraction*100}% successful · p95 ≤ {c.goals.p95Ms} ms over {c.goals.durationMs/1000}s</>}</p></>}
        </>}
      </aside>
    </div>
    <div className={s.note} data-error={studio && !message && !!hop?.failure} role="status">{message || (studio && replayStatus) ||
      (studio && drawer && blocked?"Show mission to continue your diagnosis.":undefined) ||
      (failures.length?failures.map(([k,v])=>course?.failure?fmt(v)+" failed · "+course.failure(k):k+" × "+fmt(v)).join(" · "):
      !hasSource?"Add a traffic generator to enable Run.":running?"Live · Changes affect new work. Existing queues keep draining.":"Ready · Select a node to configure it. Click a wire to inspect its connections.")}</div>
    {studio?<WorkspaceDock panelLabel={course?.panelLabel} active={drawer} choose={setDrawer} controls={controls} running={running}
      available={[...(Panel?["requests" as const]:[]),"metrics","compare","estimate",...(!guided?["notes" as const]:[]),...(!guided && resilience?["tests" as const]:[])]}
      throughput={fmt(stats.throughput)} waiting={fmt(Object.values(stats.metrics).reduce((sum,m)=>sum+m.backlog,0))} errors={fmt(serviceErrors)} limited={stats.checks?fmt(stats.reasons["rate-limited"]??0):undefined}>
      {panels}{planning}
    </WorkspaceDock>:help}
  </div>;
}









