"use client";

import {WorkspaceSkeleton} from "./WorkspaceSkeleton";
import {WorkspaceDock,type Tool} from "./WorkspaceDock";
import ws from "./workspace.module.css";
import {Planning} from "../learning/Planning";
import {Budget,CostPreview} from "./Budget";
import {provisionedUnits,units,validBudget} from "@/simulation/costs";
import {TrafficControls} from "./TrafficControls";
import {standard,validMix,withLoad,type Mix,type Adapter} from "@/simulation/workload";
import {useHistory} from "../learning/history";
import {lastLabKey,scenarioKey,draftKey,resolveVisit,workspaceUrl,type ResumePoint} from "../learning/resume";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {MilestonePath,WorkspaceMode,Repair,type Mode} from "../learning/WorkspaceMode";
import {DiagnosisPanel,TrialPanel} from "../learning/DiagnosisPanel";
import {ReviewConcepts} from "../learning/PracticeLinks";
import {MissionCard,MissionTools} from "./GuidedWorkspace";
import {LearningBar} from "../learning/LearningBar";
import {guidedNames} from "../learning/guidedNames";
import {assess,chooseDesign,inspectResult,interpretRun,predictRun,startRun} from "../learning/completion";
import {RetryExperiment,ReceiverChoice,DeliveryReplay} from "../learning/RetryExperiment";
import type {ReceiverKey} from "@/simulation/broker";
import {RunCheckPanel} from "../learning/RunCheckPanel";
import {initial,type Progress,type Course,type Task,type GuideAction,type Attempt} from "../learning/course";
import {diagnoseComponent,measure,identified,respondToTrial,diagnose,type Diagnosis} from "../learning/diagnosis";
import {labSource,measureAction} from "../learning/analytics";
import { useEffect, useEffectEvent, useRef, useState, type ComponentType } from "react";
import {
  ReactFlow, ReactFlowProvider, Background, Controls, Handle, MarkerType,
  Position, useReactFlow, useUpdateNodeInternals, NodeChangeset, type Node, type NodeProps,
} from "@xyflow/react";
import { Activity, Database, Server, Layers, Network, Play, Pause, RotateCcw, Plus, Trash2, ListOrdered, Cog, Info, BookOpen, X, Archive, Timer, Gauge } from "lucide-react";
import { ConnectionConflict, createSimulation, type Hop, type Trace } from "@/simulation/engine";
import { components } from "@/simulation/components";
import type { Challenge, Instance, Kind, Settings, Request } from "@/simulation/types";
import s from "./playground.module.css";
import { IncidentLab } from "./IncidentLab";
import {briefs,challengeLayout,labFor} from "@/simulation/engineering";
import { ChallengeReport,useChallengeTest } from "./ViralChallenge";
import { ExperimentNotes, type Experiment } from "./ExperimentNotes";

type Engine = ReturnType<typeof createSimulation>;
type Stats = ReturnType<Engine["snapshot"]>;
type Box = Node<{displayName?:string;vertical?:boolean;fixedLoad?:boolean;failed?:boolean; copy?:string; active?:boolean; metric?:string; candidate?:boolean; spec:Instance; stats?:Stats["metrics"][string]}, "box">;
type Wire = [string,string];
type Design = { boxes: Box[]; wires: Wire[] };
// Layouts, including those saved by older versions, never restore sample data.
function layoutOnly(d:Design):Design {
  return {wires:d.wires,boxes:d.boxes.map(({data:{spec},position})=>
    box({id:spec.id,type:spec.type,config:spec.config,pair:spec.pair},position.x,position.y))};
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
function Card({id,data,selected}:NodeProps<Box>) {
  const updateHandles=useUpdateNodeInternals();
  useEffect(()=>{updateHandles(id)},[id,data.vertical,updateHandles]);
  const {spec,stats:m}=data;
  const kind=spec.type, type=components[kind], Icon=icons[kind];
  const cap=m?.capacity ?? spec.config?.capacity ?? type.defaults.capacity;
  return <div className={s.card} data-candidate={data.candidate} data-failed={data.failed} data-active={data.active} data-selected={selected} data-down={m && !m.online}>
    {kind!=="traffic" && <Handle position={data.vertical?Position.Top:Position.Left} type="target"/>}
    <div><Icon color={colors[kind]} size={17}/><b>{data.displayName??spec.id}</b></div>
    <small>{m?.group?.role??type.label}{data.fixedLoad?"":" · "+fmt(cap)+"/s"}</small>
    {m?.group&&<small>{fmt(m.group.records)} links{m.group.pending?" · "+fmt(m.group.pending)+" to copy":""}</small>}
    <div className={s.meter}><i style={{width:(m?.utilization??0)*100+"%",background:colors[kind]}}/></div>
    <small style={{color:m?.backlog?"#ffbc85":undefined}}>{data.metric??(m&&!m.online?"Offline":m?.broker?fmt(m.broker.queued)+" ready · "+fmt(m.broker.waiting)+" retrying":m?.backlog?fmt(m.backlog)+" queued":m?.received?fmt(m.finished)+" processed":"Idle")}</small>
    {data.copy!==undefined && <small className={s.copy} title={data.copy}>{data.copy}</small>}
    {m?.quota && !data.metric && <small>{fmt(m.quota.allowed)} allowed · {fmt(m.quota.denied)} limited</small>}
    {type.outputs.length>0 && <Handle position={data.vertical?Position.Bottom:Position.Right} type="source"/>}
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
  lesson?:{task:Task;act:(action?:GuideAction)=>void;display?:(id:string)=>string};
  firstRequest?:{next:()=>void};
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
  traffic?:Adapter;
  architectureFirst?:boolean;
  course?:Course;
  resilience?:boolean; siblings:{href:string;label:string}[];
  progression?:{note:string;steps:{title:string;detail:string;profile:number;guidedProfile?:number;workspace?:Workspace}[]};
};
export function Playground(props:Props) {
  // A fresh navigation must resolve the requested mission before autosave writes
  // the URL. Back/forward navigation can still restore the cached workspace.
  const {bfcacheId}=useRouter();
  return <ReactFlowProvider key={props.architectureFirst?bfcacheId:undefined}><Editor {...props}/></ReactFlowProvider>;
}

function Editor(props:Props) {
  const {resilience,siblings,progression,course}=props;
  const studio=props.architectureFirst;
  const [beforeArrange,rememberPositions]=useState<Map<string,Box["position"]>>();
  const [paletteOpen,setPaletteOpen]=useState(true);
  const [showTools,toggleTools]=useState(false);
  const [drawer,setDrawer]=useState<Tool>();
  const [guided,setGuided]=useState(!!course);
  const [lesson,choose]=useState(0);
  const [wireFeedback,setWireFeedback]=useState("");
  const [progress,update]=useState(initial);
  const {records,unavailable}=useHistory(course?.id,progress.done);
  const earned=course?.missions.filter(m=>records[course.id]?.includes(m.id)).map(m=>m.id)??[];
  const [requests,reveal]=useState(false);
  function selectMission(i:number){
    if(progression){switchStep(i);return}
    if(i!==lesson){
      if(course?.missions[i].exercise) run(false);
      update(old=>({...old,facts:{},attempt:undefined,diagnosis:undefined}));
    }
    if(studio && i!==lesson){
      setDrawer(undefined);
      if(course?.nextTask){run(false);highlight(undefined);revise(r=>r+1);say("");toggleTools(false)}
    }
    choose(i);
    reveal(false);
  }
  const [step,setStep]=useState(0);
  const mission=progression?step:lesson;
  const active=guided?course?.missions[mission]:undefined;
  const exercise=active?.exercise;
  const diagnosis=progress.diagnosis;
  const trial=active?.trial;
  const diagnosing=!!(studio && diagnosis && (trial?diagnosis.evidence && (!trial.requireFault || diagnosis.faultSeen) && !identified(diagnosis,trial):
    exercise && diagnosis.incident && diagnosis.answer!==diagnosis.incident.id));
  const blocked=trial?(!diagnosis || (!!diagnosis.evidence && (!trial.requireFault || diagnosis.faultSeen) && !identified(diagnosis,trial))):
    !!exercise && (!diagnosis || (!!diagnosis.incident && diagnosis.answer!==diagnosis.incident.id));
  const [challengeMode,setChallengeMode]=useState(false);
  const lab=labFor(course?.id);
  const brief=lab&&briefs[lab];
  const limit=brief?.limit??0;
  const [returnStep,setReturnStep]=useState(0);
  function workspaceFor(index:number,testing:boolean):Workspace{
    const space=progression?.steps[index]?.workspace??props;
    return testing&&lab&&progression?{...space,challenge:challengeLayout(lab,space.challenge)}:space;
  }
  const workspace=workspaceFor(step,challengeMode);
  const {challenge:base,panel:Panel,valueLabel,experiments}=workspace;
  const [mix,setMix]=useState(standard);
  const [budget,setBudget]=useState<number>();
  const c=withLoad(base,mix,props.traffic);
  const customIndex=c.workloads?.length??0;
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
  const [pasteSuccess,setPasteSuccess]=useState<Stats>();
  const [moving,animate]=useState<string[]>([]);
  const [running,run]=useState(false);
  const [receiverKey,setReceiverKey]=useState<ReceiverKey>("none");
  const [profile,setProfile]=useState(0);
  const [fromDemo,setFromDemo]=useState(false);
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

  const hasSource=boxes.some(b=>b.data.spec.type==="traffic");
  const graph=(d:Design)=>({nodes:d.boxes.map(b=>b.data.spec),edges:d.wires});
  const test=useChallengeTest({...c,...graph(design)},lab,props.traffic);
  const attempt=challengeMode&&!test.changed?test.result:undefined;
  const extra=attempt&&"summary" in attempt?attempt:undefined;
  const latest=attempt&&"samples" in attempt?attempt.samples.at(-1):undefined;
  const view=attempt?.stats??stats;
  const metrics=view.metrics[chosen];
  const kinds=guided && course && !progression ? c.available.filter(kind=>course.missions.slice(0,mission+1).some(m=>m.add?.includes(kind)) || boxes.some(b=>b.data.spec.type===kind)) : c.available;
  function observe(d:Design,snapshot:Stats,event?:Attempt,reset=false,stage=mission,tick=false,retry=false,connected=false){
    if(!course || (lab && (!guided || challengeMode)))return;
    const context={...graph(d),stats:snapshot,stage,guided,tick};
    const evaluate=(p:Progress)=>lab?assess(course,p,context,event,connected):course.observe(p,context,event);
    update(old=>{
      if(reset && progression){
        const done=stage===mission?old.done.filter(id=>id!==course.missions[stage].id):old.done;
        const attempt=retry && trial?old.diagnosis:undefined;
        return evaluate({done,facts:{},attempt:retry?old.attempt:undefined,diagnosis:attempt?.recovered?
          {...attempt,recovered:false,passed:false,latest:attempt.evidence}:attempt});
      }
      const next=evaluate(reset?initial():old);
      const d=next.diagnosis;
      if(!exercise || !d || d.recovered) return next;
      if(d.incident && !snapshot.metrics[d.incident.id]) return {...next,diagnosis:undefined};
      return {...next,diagnosis:{...d,stableMs:0,sample:undefined}};
    });
  }
  const onTick=useEffectEvent((next:Stats)=>{
    if(!course || !active || !exercise || !diagnosis || diagnosis.recovered) return observe(design,next,undefined,false,mission,true);
    const context={...graph(design),stats:next,stage:mission,guided,tick:true};
    const measured=measure(assess(course,progress,context),context,active.id,exercise);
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
    void flow.fitBounds({x:x-15,y:y-5,width:Math.max(...xs)-x+204,height:Math.max(...ys)-y+(studio?132:110)},{padding:studio?0.045:0.1});
  }
  function arrange(){
    // Only move cards. Do not restart the engine, interrupt a replay or touch the wires.
    const idleCache=(b:Box)=>b.data.spec.type==="cache" && !wires.some(([,to])=>to===b.id);
    const rows=[
      boxes.filter(b=>b.data.spec.type==="traffic" || idleCache(b)),
      boxes.filter(b=>b.data.spec.type==="balancer"),
      boxes.filter(b=>b.data.spec.type==="app"),
      boxes.filter(b=>b.data.spec.type==="database" || (b.data.spec.type==="cache" && !idleCache(b)))
    ];
    let row=0;
    const positions=new Map<string,Box["position"]>();
    for(const group of rows){
      for(let i=0;i<group.length;i+=2){
        const pair=group.slice(i,i+2);
        pair.forEach((b,j)=>positions.set(b.id,{x:pair.length===1?120:224*j+8,y:20+row*176}));
        row++;
      }
    }
    const moved=boxes.map(b=>({...b,position:(beforeArrange??positions).get(b.id)??b.position}));
    rememberPositions(beforeArrange?undefined:new Map(boxes.map(b=>[b.id,b.position])));
    setDesign({...design,boxes:moved});
    fit(moved);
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

  function change(d:Design,replace=false,nextProfile=profile,challenge=c,stage=mission,retry=false,switching=false) {
    if(challengeMode&&test.busy&&!switching){say("Stop the test before editing the design.");return false}
    try {
      if(replace){
        const fresh=createSimulation({...challenge,...graph(d)},components);
        fresh.setWorkload(nextProfile);
        if(challenge.workloads?.[nextProfile-1]?.receiverKey){
          if(retry && (!guided || progress.attempt?.baseline))fresh.setReceiverKey(receiverKey);
          else setReceiverKey("none");
        }
        setProfile(nextProfile);
        restart(s=>s+1); setEngine(fresh);
        const snapshot=fresh.snapshot();
        show(snapshot); if(!challenge.id.endsWith("-challenge"))observe(d,snapshot,undefined,true,stage,false,retry); run(false); pick(""); fit(d.boxes);
      } else {const next=engine.edit(graph(d));show(next);observe(d,next,undefined,false,stage,false,false,d.wires.length>wires.length && !course?.hasPath?.(context))}
      if(replace || d.boxes.length!==boxes.length)rememberPositions(undefined);
      highlight(undefined); setDesign(d); say(""); animate([]); revise(r=>r+1);
      if(studio) setUndo(undefined);
      if(!d.boxes.some(b=>b.data.spec.type==="traffic")) run(false);
      return true;
    } catch(e) {
      say(e instanceof ConnectionConflict?e.message+" Use × beside that wire in the inspector.":e instanceof Error?e.message:"Unsupported design");
      return false;
    }
  }
  function add(kind:Kind,point?:{x:number;y:number}) {
    if(!c.available.includes(kind)) return;
    let i=serial;
    while(boxes.some(b=>b.id===kind+i)) i++;
    number(i+1);
    const id=names?.next(kind)??kind+i;
    const column={scheduler:3,object:3,traffic:0,balancer:1,app:2,cache:3,database:3,queue:3,worker:4,limiter:3}[kind];
    let y=kind==="database"?205:65;
    let x=column*218+28;
    if(task && kind==="cache"){y=24}
    if(task && kind==="app" && boxes.some(b=>b.data.spec.type==="app"))y=265;
    if(narrow()){
      x=build?88:boxes.length%2?145:32;
      y=boxes.length*(build?166:132)+32;
    }
    while(boxes.some(b=>Math.abs(b.position.x-x)<185 && Math.abs(b.position.y-y)<108)) y+=130;
    const b=box({id,type:kind},point?point.x-87:x,point?point.y-45:y);
    if(change({...design,boxes:[...boxes,b]})){pick(id);if(!point)fit([...boxes,b])}
  }
  function pairIds(id:string){
    const root=boxes.find(b=>b.data.spec.pair&&(b.id===id||b.data.spec.pair.peer===id));
    return root?[root.id,root.data.spec.pair!.peer]:[id];
  }
  const limiterIds=lab==="rate-limiter"?boxes.filter(b=>b.data.spec.type==="limiter").map(b=>b.id):[];
  const counterControl=current?.type==="app" && limiterIds.length>0;
  const counterFor=(id:string)=>wires.find(([source,target])=>source===id && limiterIds.includes(target))?.[1];
  const counter=counterFor(chosen);
  function changeCounter(target:string){
    const next=wires.filter(([from,to])=>from!==chosen || to!==counter);
    if(target)next.push([chosen,target]);
    if(change({...design,wires:next})){
      say(target?chosen+" now uses "+target+".":chosen+" is disconnected from "+counter+".");
    }
  }
  function connect(from:string,to:string) {
    if(limiterIds.includes(to) && counterFor(from) && boxes.find(b=>b.id===from)?.data.spec.type==="app"){
      pick(from);
      inspector.current?.scrollTo({top:0});
      say(from+" already uses "+counterFor(from)+". Choose "+to+" under Request counter in the inspector to replace it.");
      return;
    }
    const additions=pairIds(to).map<Wire>(id=>[from,id]);
    change({...design,wires:[...wires,...additions]});
    pick(from);
  }
  function scaleDatabase(mode:"replica"|"shard"|"single",target=chosen){
    const [id,existing]=pairIds(target);
    const root=boxes.find(b=>b.id===id)!;
    let peer=existing;
    const next={boxes:[...boxes],wires:[...wires]};
    if(!peer){
      let i=1;
      while(boxes.some(b=>b.id==="database"+i))i++;
      peer=names?.next("database")??"database"+i;
      const {x}=root.position;
      let y=root.position.y+160;
      while(boxes.some(b=>Math.abs(b.position.x-x)<185&&Math.abs(b.position.y-y)<145))y+=160;
      next.boxes.push(box({id:peer,type:"database",config:root.data.spec.config},x,y));
      for(const [from,to] of wires)if(to===id)next.wires.push([from,peer]);
    }else if(mode==="single"){
      next.boxes=boxes.filter(b=>b.id!==peer);
      next.wires=wires.filter(w=>!w.includes(peer));
    }
    const pair=mode==="single"?undefined:{mode,peer};
    next.boxes=next.boxes.map(b=>b.id!==id?b:{...b,data:{spec:{...b.data.spec,pair}}});
    if(change(next)){pick(id);fit(next.boxes);say(task?"":mode==="single"?"All records are back on "+id+".":mode==="replica"?
      "Snapshot copied. Open a link twice without a cache to see reads take turns.":"Records divided by short code. Open summer and bay to see different routes.")}
  }
  function advanceDatabase(ms:number){
    run(false);highlight(undefined);animate([]);
    const snapshot=engine.advance(ms,false);
    show(snapshot);observe(design,snapshot);revise(r=>r+1);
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
      say(boxes.length?"Layout replaced. Live records cleared.":"");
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
    id:keyOf(w),source:w[0],target:w[1],animated:traced||((challengeMode?test.busy&&attempt?.moving.includes(keyOf(w)):running&&moving.includes(keyOf(w)))),
    markerEnd:backward?undefined:{type:MarkerType.ArrowClosed,color:traced?accent:"#82b3e8"},
    markerStart:backward?{type:MarkerType.ArrowClosed,color:accent}:undefined,
    style:{stroke:traced?accent:(challengeMode?test.busy&&attempt?.moving.includes(keyOf(w)):running&&moving.includes(keyOf(w)))?"#64efcd":"#82a6da",strokeWidth:traced?4:2.5,animationDirection:backward?"reverse":"normal"} as const,
  };});
  const serviceErrors=stats.failures-(stats.checks?stats.reasons["rate-limited"]??0:0);
  const failures=Object.entries(stats.reasons).filter(([key])=>!stats.checks || key!=="rate-limited");
  const context={...graph(design),stats,stage:mission};
  const names=guided && lab && !challengeMode ? guidedNames(context.nodes,lab) : undefined;
  const pathStep=studio && guided && ready && !showTools && !(firstJourney && mission<2) && mission<=2
    ? course?.firstBuild?.(context) : undefined;
  const modes=!!(studio && lab);
  const currentMission=active?.id;
  const hasCredit=!!currentMission && earned.includes(currentMission);
  useEffect(()=>{
    if(!ready || !lab || !studio)return;
    measureAction({name:"lab_opened",lab,source:labSource()});
    if(challengeMode || !guided){
      measureAction({name:challengeMode?"challenge_entered":"sandbox_entered",lab});
    }else if(currentMission && !hasCredit){
      measureAction({name:"mission_started",lab,mission:currentMission});
    }
  },[ready,lab,studio,challengeMode,guided,currentMission,hasCredit]);
  const scenarioGuide=!!(modes && progression && guided && active);
  const completed=new Set([...earned,...progress.done]);
  const passed=!!active && progress.done.includes(active.id);
  const inspecting=active?.inspectResult && progress.inspection?.mission===active.id && !passed ? active.inspectResult : undefined;
  const emptyGuide=scenarioGuide && !boxes.length && !showTools;
  const repairing=!!(trial && diagnosis ? identified(diagnosis,trial) : diagnosis?.incident && diagnosis.answer===diagnosis.incident.id);
  const build=!running && pathStep && (mission<2 || !("ready" in pathStep)) ? pathStep : undefined;
  const guidedLoad=!!(exercise && pathStep && "ready" in pathStep && profile===0);
  const verifyWire=!!(build && "ready" in build && active?.requiresConnection && !passed && !earned.includes(active.id));
  const creating=build && "ready" in build && mission===1;
  const source=context.nodes.find(n=>n.type==="traffic");
  const suggested=studio && guided && ready && mission>=3 && active
    ? course?.nextTask?.({...context,running,mission:active.id,progress,copies:engine.copies,keys:source?engine.trafficKeys(source.id):[]}) : undefined;
  const task=showTools?undefined:suggested && names?{...suggested,
    title:names.instruction(suggested.title),why:names.instruction(suggested.why),label:names.instruction(suggested.label)
  }:suggested;
  const focused=!!(build || task || guidedLoad);
  const inlineGuide=lab==="url-shortener" && !!(creating || task);
  const openTool=focused ? (creating || task ? "requests" : undefined) : drawer;
  const action=task?.action;
  const standalone=modes && (!guided || scenarioGuide);
  const showInspector=!focused && !emptyGuide && (!standalone || !!current);
  const showPalette=!focused && (scenarioGuide?showTools:!standalone || paletteOpen);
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
  // Keep the ports on the short side of a stacked first build, including after switching modes.
  const vertical=!!course?.firstBuild && boxes.length>1 && boxes.length<=3 && boxes.every((b,i)=>
    b.data.spec.type===["traffic","app","database"][i] &&
    (!i || (Math.abs(b.position.x-boxes[i-1].position.x)<160 && b.position.y-boxes[i-1].position.y>115)));
  const stacked=modes && boxes.length>1 && wires.length>0 && wires.every(([from,to])=>{
    const start=boxes.find(b=>b.id===from),end=boxes.find(b=>b.id===to);
    return start && end && end.position.y-start.position.y>115;
  });
  const frame=boxes.map(b=>{
    const copy=hop?.storage?.find(r=>r.id===b.id);
    const m=attempt?.stats.metrics[b.id];
    const peak=extra?.peakBacklog[b.id]??m?.peakQueue??0;
    const label=b.data.spec.type==="traffic"?(attempt&&!attempt.done?fmt(extra?.rate??latest?.arrivals??0)+" requests/s":"Fixed test"):m?.quota?fmt(m.quota.allowed)+" allowed · "+fmt(m.quota.denied)+" limited":attempt?.done&&peak?"Peak queue "+fmt(peak):m?.backlog?fmt(m.backlog)+" queued":m?fmt(m.finished)+" processed":"Ready";
    const connecting=action && "connect" in action ? action : build && "connect" in build ? build : undefined;
    return {...b,selected:connecting ? connecting.connect.includes(b.id) : b.id===chosen,data:{...b.data,displayName:names?.display(b.id),vertical:vertical||stacked,fixedLoad:challengeMode&&b.data.spec.type==="traffic",candidate:diagnosing,metric:challengeMode?label:coach?.(context,b.data.spec,progress).metric,active:hop?.node===b.id,failed:challengeMode?!!(m&&(m.backlog||m.rejected)):!!hop?.failure && hop.node===b.id,stats:challengeMode?m:stats.metrics[b.id],
      copy:copy ? copy.value??"Empty" : undefined}};
  });
  const selectedType=current && components[current.type];
  const targets=boxes.filter(b=>(!counterControl || b.data.spec.type!=="limiter") && selectedType?.outputs.includes(b.data.spec.type) &&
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
    if(inGuide && course?.missions[index].requiresConnection) layout.wires=layout.wires.slice(0,-1);
    if(wire) layout.wires=layout.wires.filter(([a,b])=>a!==wire[0]||b!==wire[1]);
    return layout;
  }
  function switchStep(index:number,initialGuide?:boolean,testing=false){
    const opening=initialGuide!==undefined;
    if(!progression || (running&&!opening) || (!opening && index===step)) return;
    const target=progression.steps[index];
    const next=workspaceFor(index,testing);
    const id=next.challenge.id;
    if(!opening||ready) drafts.current.set(c.id,design);
    let layout=drafts.current.get(id);
    let saved="";
    if(studio && course){
      try{
        const manualLayout=readLayout("sysforge.playground."+id);
        if(manualLayout) saved=JSON.stringify(manualLayout);
      }catch{say("Could not read the saved layout.")}
      try{layout??=readLayout(scenarioKey(course.id,id))}catch{ /* Ignore invalid drafts. */ }
    }
    const fallback=opening && !index&&!testing?{boxes:[],wires:[]}:guidedStarter(next,index,initialGuide??guided);
    const load=(initialGuide??guided) && !testing ? target.guidedProfile??target.profile : target.profile;
    const apply=(d:Design)=>change(d,true,load,next.challenge,index,false,true);
    const restored=layout && apply(layout);
    if(!restored && !apply(fallback)) return;
    if(modes){toggleTools(false);pick("");highlight(undefined)}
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
      }else localStorage.setItem(draftKey(c.id),JSON.stringify({...point,budget:c.costs?budget:undefined,mix:props.traffic?mix:undefined,layout:JSON.parse(raw)}));
      if(course && boxes.length) localStorage.setItem(lastLabKey,course.id);
      if(draftError) queueMicrotask(()=>setDraftError(false));
    }catch{if(!draftError) queueMicrotask(()=>setDraftError(true))}
    const url=new URL(window.location.href);
    if(challengeMode&&brief)url.searchParams.set("challenge",brief.slug);
    else url.searchParams.delete("challenge");
    const next=workspaceUrl(url,point);
    if(next!==window.location.pathname+window.location.search+window.location.hash) window.history.replaceState(null,"",next);
  });
  const missionId=course?.missions[challengeMode&&progression?returnStep:mission].id;
  useEffect(()=>{
    if(studio && ready && missionId) persist(signature,{mission:missionId,guided,profile,challenge:challengeMode?brief?.slug:undefined});
  },[studio,ready,signature,missionId,guided,profile,mix,budget,challengeMode,brief]);
  const openFromPath=useEffectEvent(()=>{
    if(!course || opened.current) return;
    opened.current=true;
    const params=new URLSearchParams(window.location.search);
    setFromDemo(course.id==="url-shortener" && params.get("from")==="demo");
    setFirstJourney(course.id==="url-shortener" && params.get("journey")==="first");
    if(studio){
      if(progression){
        let saved:ResumePoint|undefined;
        try{saved=JSON.parse(localStorage.getItem(draftKey(course.id))??"null")}catch{ /* Start at the first mission. */ }
        const visit=resolveVisit(params,course.missions.map(m=>m.id),saved);
        const testing=!!brief&&params.get("challenge")===brief.slug;
        setReturnStep(visit.index);
        setChallengeMode(testing);
        setGuided(!testing&&visit.guided);
        switchStep(testing&&brief?brief.stage:visit.index,!testing&&visit.guided,testing);
        if(testing){setDrawer("viral");say("")}
        setReady(true);
        return;
      }
      let draft:(ResumePoint & {layout:Design;mix?:Mix;budget?:number})|undefined;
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
        const savedMix=validMix(draft.mix)?draft.mix:standard;
        setMix(savedMix);
        if(c.costs&&validBudget(draft.budget))setBudget(draft.budget);
        restored=change(draft.layout,true,workload,withLoad(base,savedMix,props.traffic),visit.index);
        if(restored) say("Resumed local draft. Live records and simulation results start empty.");
      }
      if(c.id==="url-shortener" && params.get("challenge")==="viral"){
        setGuided(false);
        setChallengeMode(true);setDrawer("viral");
        if(!restored)restored=change(starter(workspace),true,0,c,visit.index);
      }
      if(!restored && visit.index>0){
        try{
          const saved=readLayout(storage+".checkpoint");
          if(saved) restored=change(saved,true,0,c,visit.index);
        }catch{ /* Use Starter for an invalid checkpoint. */ }
        if(!restored) change(starter(workspace),true,0,c,visit.index);
        say(restored?"Restored your wiring. Create a new link to test it.":"Loaded Starter with a sample link.");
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
    frame=requestAnimationFrame(()=>fitWorkspace());
    return ()=>{observer.disconnect();cancelAnimationFrame(frame)};
  },[studio,ready]);
  // A sticky drawer can otherwise cover the lower nodes on short screens.
  useEffect(()=>{
    if(inlineGuide || !studio || !ready || (!openTool && !diagnosing && !repairing))return;
    const frame=requestAnimationFrame(()=>{
      const area=canvas.current;
      const dock=area?.closest("main")?.querySelector("."+ws.dock);
      if(!area || !dock || !dock.getClientRects().length)return;
      const bounds=area.getBoundingClientRect();
      const overlap=bounds.bottom-dock.getBoundingClientRect().top;
      if(overlap>0 && bounds.top>64)window.scrollBy(0,Math.min(overlap+8,bounds.top-64));
    });
    return ()=>cancelAnimationFrame(frame);
  },[studio,ready,openTool,diagnosing,repairing,inlineGuide]);
  const title=props.challenge.name.replace(/^Design a /,"");
  const path=[c.nodes[0]];
  for(const n of path){
    const next=c.nodes.find(v=>v.id===c.edges.find(([from])=>from===n.id)?.[1]);
    if(!next || path.includes(next)) break;
    path.push(next);
  }
  const replayStatus=hop && <>{hop.from ? hop.from+" → " : ""}{hop.node} · {hop.failure ? hop.status ?? "Request failed" : ((hop.kind==="object" || hop.kind==="cache" || hop.kind==="database" ? hop.kind+" " : "")+hop.action)} · {hop.ms} ms{hop.explanation && <div>{hop.explanation}</div>}</>;
  const decision=active?.check?.decision;
  function applyDecision(choice:string){
    if(!active || !decision || running)return;
    const field=decision.setting;
    if(field){
      const targets=boxes.filter(b=>b.data.spec.type===field.kind && wires.some(([,id])=>id===b.id));
      if(!targets.length){say("Connect the "+components[field.kind].label.toLowerCase()+" or load Starter first.");return}
      const next=boxes.map(b=>{
        const spec=b.data.spec;
        if(!targets.includes(b))return b;
        const config={...spec.config,[field.field]:Number(choice)};
        return {...b,data:{spec:{...spec,config}}};
      });
      if(!change({...design,boxes:next}))return;
    }
    update(old=>chooseDesign(old,active,choice));
  }
  const controls=challengeMode?<>
    <button className={s.run} disabled={!!test.blocked} onClick={()=>{
      say("");
      if(test.busy){test.stop();return}
      setDrawer("viral");test.start();
    }}>{test.busy?"Stop test":test.result?"Retest design":"Test my design"}</button>
    <strong style={{color:test.cost>limit?"#ffac98":"#88efd3"}}>Cost {test.cost.toFixed(2)} / {limit}</strong>
  </>:<>
        <button onClick={()=>change(design,true)} title="Keep layout and reset simulation"><RotateCcw size={14}/> Reset run</button>
        <button className={s.run} disabled={!hasSource || (blocked&&!running)} onClick={()=>{
          if(progression&&!running) reveal(true);
          const seed=decision?.generate && progress.attempt?.choice;
          if(finished || (seed && !stats.elapsedMs)){
            const workload=seed && decision?.generate?{...c,generate:decision.generate(seed)}:c;
            if(change(design,true,profile,workload,mission,true)){
              if(active?.check)update(old=>startRun(old,active));
              run(true);
            }
            return;
          }
          if(!running && active?.check && !stats.elapsedMs)update(old=>startRun(old,active));
          highlight(undefined);say("");revise(r=>r+1);run(!running)
        }}>{running?<Pause size={15}/>:<Play size={15}/>}{running?"Pause":finished?"Run again":"Run"}</button>
        {c.costs&&<Budget nodes={graph(design).nodes} limit={budget} setLimit={setBudget}
          offline={boxes.filter(b=>stats.metrics[b.id]?.online===false).map(b=>b.id)}/>}
  </>;
  function applyTraffic(rate:number){
    return change({...design,boxes:boxes.map(b=>{
      const spec=b.data.spec;
      return spec.type==="traffic"?{...b,data:{spec:{...spec,config:{...spec.config,capacity:rate}}}}:b;
    })});
  }
  function switchMode(mode:Mode){
    if(challengeMode)test.stop();
    if(lab)update(old=>({...initial(),done:old.done}));
    if(progression && brief){
      if(mode==="challenge"){
        setReturnStep(step);
        switchStep(brief.stage,false,true);
      }else if(challengeMode){
        switchStep(returnStep,mode==="guided");
      }else if(progression.steps[step].guidedProfile!==undefined){
        switchStep(step,mode==="guided");
      }else if(trial || course?.missions[step].trial){
        update(old=>({...old,diagnosis:old.diagnosis?.recovered?old.diagnosis:undefined}));
      }
    }
    run(false);highlight(undefined);revise(r=>r+1);say("");toggleTools(false);pick("");setPaletteOpen(true);
    setDrawer(mode==="challenge"?"viral":undefined);
    setChallengeMode(mode==="challenge");
    setGuided(mode==="guided");
    if(exercise)update(old=>({...old,diagnosis:old.diagnosis?.recovered?old.diagnosis:undefined}));
  }
  function act(a:GuideAction){
    say("");
    if("add" in a)add(a.add);
    if("connect" in a)connect(...a.connect);
    if("disconnect" in a)change({...design,wires:wires.filter(([x,y])=>x!==a.disconnect[0]||y!==a.disconnect[1])});
    if("online" in a){
      engine.setOnline(a.online,a.value);show(engine.snapshot());highlight(undefined);revise(n=>n+1);
    }
    if("pause" in a)run(false);
    if("tools" in a)toggleTools(true);
    if("scale" in a)scaleDatabase(a.mode,a.scale);
    if("wait" in a)advanceDatabase(a.wait);
    if("next" in a){
      if(course && mission+1<course.missions.length)selectMission(mission+1);
      else switchMode("challenge");
    }
  }
  const incident=diagnosis?.incident;
  function repairCost(capacity:number){
    if(!incident || !Number.isFinite(capacity) || capacity<1)return null;
    const costAt=(rate:number)=>provisionedUnits(context.nodes.map(node=>node.id===incident.id
      ? {...node,config:{...node.config,capacity:rate}} : node),components);
    const before=costAt(incident.capacity);
    const after=costAt(capacity);
    const delta=after-before;
    return <span role="status">System cost · {units(before)} → {units(after)} units ({delta===0?"unchanged":(delta>0?"+":"")+units(delta)})</span>;
  }
  function startLoad(){
    if(exercise && applyTraffic(exercise.demand))run(true);
  }
  const planning=(
    <Planning budget={budget} drawer={studio?(drawer==="compare"||drawer==="estimate"?drawer:"closed"):undefined} key={c.id+":"+profile+JSON.stringify(mix)} challenge={c} profile={profile} running={running}
      layout={{...graph(design),offline:boxes.filter(b=>stats.metrics[b.id]?.online===false).map(b=>b.id)}}
      apply={applyTraffic}/>
  );
  const help=<>
    {guided && !progression && <small>Sandbox includes every component, experiment notes and resilience tests. Switching modes keeps your links. Starter, Blank, Load and Reset run start a new run and clear live records. Earned missions stay saved.</small>}
    <details><summary>How this run works</summary>
      {!trial && description} {c.requestTypes.join(" / ")}. Measurements accumulate since reset. Throughput counts successful requests per simulated second. p95 covers successful requests only. Moving a node leaves traffic unchanged. Removing a node fails interrupted work. {c.available.includes("cache") && "Cache TTL changes affect new writes."} Saving stores only the layout, connections and settings. Blank, Starter and Load replace this run.
    </details>
  </>;
  const panels=<>
    {!(challengeMode&&progression)&&<><div hidden={studio?drawer!=="notes":guided}><ExperimentNotes id={c.id} experiments={experiments} siblings={siblings}
      scenarioIndex={schedule?profile:progression && experiments.length===1?0:undefined} scenarioNumber={progression?step+1:undefined}/></div>
    <div hidden={studio?openTool!=="requests":guided&&!requests}>
      {inspecting && <button onClick={()=>{setDrawer(undefined);canvas.current?.scrollIntoView({block:"center"})}}>{inspecting.question} Select on canvas</button>}
      {Panel && <Panel lesson={task?{display:names?.display,task:{...task,label:"next" in task.action ? course?.missions[mission+1]?"Next · "+course.missions[mission+1].title:course?.finalChallenge?"Try 3,000 requests/s →":"Try the challenge":task.label},act:(choice)=>act(choice??task.action)}:undefined} firstRequest={creating?{next:()=>{highlight(undefined);selectMission(2)}}:undefined} guided={guided} awaitingDiagnosis={blocked} key={session} sources={boxes.filter(b=>b.data.spec.type==="traffic").map(b=>b.id)}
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
        if(lab==="pastebin")setPasteSuccess(trace.result?.ok?snapshot:undefined);
        if(active?.check?.manual && request.type==="publish" && trace.result?.ok)update(old=>startRun(old,active));
        observe(design,snapshot,{trace,request});
        return trace;
      }}/>}
    </div><div hidden={studio?drawer!=="tests":guided}>{resilience && <IncidentLab budget={budget} challenge={{...c,...graph(design)}} live={engine} profile={profile} running={running}/>}</div></>}
    {lab&&challengeMode&&<div hidden={drawer!=="viral"}>
      <ChallengeReport lab={lab} test={test} inspect={id=>{pick(id);inspector.current?.scrollTo({top:0});setDrawer(undefined)}}/>
    </div>}
    <div hidden={studio && drawer!=="metrics"}>
    <div className={s.strip}>
      {[["Simulated time",fmt(stats.elapsedMs/1000)+" s"],[schedule?"Accepted / sec":"Throughput",fmt(stats.throughput)+"/s"],[schedule?"p95 acceptance":"p95 latency",stats.p95Ms===null?"—":stats.p95Ms+" ms"],[schedule?"Accepted":"Succeeded",fmt(stats.successes)],[schedule?"Awaiting acceptance":"Pending",fmt(stats.pending)],[stats.checks?"Service errors":schedule?"Rejected":lab==="pastebin"?"Failed since reset":"Failed",fmt(serviceErrors)]].map(([name,n])=><div key={name}><small>{name}</small><strong>{n}</strong></div>)}
    </div>
    {studio && help}
    </div>
  </>;
  const dock=studio?<WorkspaceDock key="workspace" inlineGuide={inlineGuide} failureHistory={lab==="pastebin" && !challengeMode?(pasteSuccess===stats && !running?"earlier":"total"):undefined} panelLabel={course?.panelLabel} active={openTool} choose={setDrawer} controls={controls} running={challengeMode?!!test.busy:running}
      available={challengeMode?["viral"]:[...(Panel?["requests" as const]:[]),"metrics","compare","estimate",...(!guided?["notes" as const]:[]),...(!guided && resilience?["tests" as const]:[])]}
      throughput={fmt(challengeMode?latest?.completed??0:stats.throughput)} waiting={fmt(challengeMode?extra?.waiting??latest?.pending??0:Object.values(stats.metrics).reduce((sum,m)=>sum+m.backlog,0))} errors={fmt(challengeMode?attempt?.failed??0:serviceErrors)} testSummary={challengeMode&&lab!=="url-shortener"?drawer==="viral"?"":extra?.summary??"Fixed workload":undefined} limited={stats.checks?fmt(stats.reasons["rate-limited"]??0):undefined}>
      {panels}{!(challengeMode&&progression)&&planning}
    </WorkspaceDock>:help;
  if(modes && !ready)return <WorkspaceSkeleton title={title}/>;
  return <div className={studio?s.page+" "+ws.studio:s.page} data-studio={studio} data-building={focused || emptyGuide} data-mode={modes?guided?"guided":challengeMode?"challenge":"sandbox":undefined}>
    {guide && <ComponentGuide {...guide} available={c.available} close={()=>setGuide(undefined)}/>}
    <div className={s.header}>
      <div><h1><Link href={course?"/practice#"+course.id:"/practice#previews"} className="text-xs text-indigo-300">← Labs</Link>{" "}{title}</h1></div>
      <div className={s.tools}>
        {modes && course && <WorkspaceMode mode={guided?"guided":challengeMode?"challenge":"sandbox"}
          switchTo={switchMode} course={course} completed={completed} locked={!!progression && running} mission={mission} choose={selectMission}/>}
        {studio && guided && <button aria-expanded={showTools} onClick={()=>{if(modes && !progression)setDrawer(creating||task?"requests":undefined);toggleTools(!showTools)}}>{showTools?"Hide tools":"More tools"}</button>}
        {(!studio || !guided || showTools) && <>
        {!challengeMode && c.workloads && !c.schedule && <select className={s.profile} aria-label="Load workload" value={profile} onChange={e=>{
          const i=Number(e.target.value);
          engine.setWorkload(i,c.workloads?.[i-1]); setProfile(i); show(engine.snapshot());
          say(c.workloads?.[i-1]?.description??c.description);
        }}>
          <option value={0}>Default load</option>
          {c.workloads.map((w,i)=><option key={w.name} value={i+1}>{w.name}</option>)}
        </select>}
        {!challengeMode&&props.traffic&&hasSource&&<TrafficControls mix={mix} active={profile===customIndex} ms={stats.loadMs}
          rates={boxes.filter(b=>b.data.spec.type==="traffic").map(b=>b.data.spec.config?.capacity??components.traffic.defaults.capacity)}
          keys={[...new Set(boxes.filter(b=>b.data.spec.type==="traffic").flatMap(b=>engine.trafficKeys(b.id)))]}
          pause={()=>run(false)} apply={(next,rate)=>{
            if(rate!==undefined&&!change({...design,boxes:boxes.map(b=>{
              const spec=b.data.spec;
              return spec.type==="traffic"?{...b,data:{spec:{...spec,config:{...spec.config,capacity:rate}}}}:b;
            })}))return false;
            const load=withLoad(base,next,props.traffic).workloads![customIndex-1];
            engine.setWorkload(customIndex,load);
            setMix(next);setProfile(customIndex);show(engine.snapshot());say(load.description);
            return true;
          }}/>}
        </>}
        {!focused && (!scenarioGuide || showTools) && <>
        <button title="Replace the current run with the sample architecture" onClick={()=>replaceLayout(guidedStarter(workspace,mission))}>Starter</button>
        <button onClick={()=>replaceLayout({boxes:[],wires:[]})}>Blank</button>
        </>}
        {studio && ready && <small className={ws.saveState} title="Applied changes resume automatically on this browser. Save keeps a separate layout. Live records reset on reload.">
          {draftError?"Draft unavailable":dirty?(manual?"Draft · differs from save":"Draft autosaved"):manual?"Layout saved":"Local draft"}
        </small>}
        {(!studio || !guided || showTools) && <>
        <button onClick={save} title="Save a separate copy of the layout and applied settings">Save</button>
        <button onClick={load} disabled={studio && !manual} title="Restore the manual save and clear live records">Load</button>
        </>}
        {studio && undo && <button onClick={()=>{if(change(undo,true)){setUndo(undefined);say("Previous layout restored. Live records start empty.")}}}>Undo layout</button>}
        {!studio && controls}
      </div>
    </div>
    {modes && guided && course?.milestones && <MilestonePath course={course} mission={mission} completed={completed}/>}
    {build && course && <MissionCard course={course} index={mission}
      title={verifyWire?"Your path is connected. Where is the destination saved?":creating?"Create the concert link, then follow it":fromDemo && !boxes.length && mission===0?"You fixed the demo. Now build the concert link before it goes viral.":build.title}
      detail={verifyWire?wireFeedback || "Select the component on the canvas that remembers the link after the app restarts.":creating?"Where will the ticket address be saved? Follow a fan’s click to check your prediction.":<>
        {names?.instruction(build.detail)??build.detail}
        {fromDemo && !boxes.length && mission===0 && <> This time the app is faster. What might slow down instead?</>}
      </>}>
      {"add" in build ? <button draggable
        onDragStart={e=>e.dataTransfer.setData("application/sysforge",build.add)}
        onClick={()=>add(build.add)}><Plus size={17}/>Add {components[build.add].label.toLowerCase()}</button>
        : "connect" in build ? <div>
          <button onClick={()=>connect(...build.connect)}>Connect {build.connect.map(id=>names?.display(id)??id).join(" → ")}</button>
          <small>Or drag from green to blue.</small>
        </div> : !creating && !verifyWire && <button onClick={()=>{say("");selectMission(1)}}>Next · Create and open →</button>}
    </MissionCard>}
    {scenarioGuide && active && course && <MissionCard course={course} index={mission}
      title={passed?"Mission complete":active.goal}
      detail={passed?active.lesson:!boxes.length?"Load the starter design to explore the request path, or use More tools to build your own.":
        inspecting?<span role="status">{inspecting.question} {progress.inspection?.retry?inspecting.hint:"Select it on the canvas."}</span>:
        active.check?.baseline && progress.attempt?.started && !progress.attempt.evidence?
          <RetryExperiment stats={stats} baseline={progress.attempt.baseline} running={running} value={receiverKey}/>:
        active.check?<RunCheckPanel stats={stats} choose={applyDecision} rule={active.check} attempt={progress.attempt} running={running} finished={finished}
          predict={choice=>update(old=>predictRun(old,active,choice))}
          answer={choice=>update(old=>interpretRun(old,active,choice))}/>:
        course.advise(context) || active.investigate?.(progress.facts) || (trial?null:running?"Watch the requests move. Select a component to inspect its work.":
        finished?"Inspect the results. Select a component to change its settings and try again.":
        active.startInPanel?
          "Use "+course.panelLabel+" to send a request. Follow it through the components.":
          "Press Run and watch the request path. Open "+course.panelLabel+" to check the results.")}>
      {passed ? <button disabled={running} onClick={()=>mission+1<course.missions.length?selectMission(mission+1):switchMode("challenge")}>
        {mission+1<course.missions.length?"Next · "+course.missions[mission+1].title:"Try the challenge"} →
      </button> : !boxes.length && !showTools ?
        <button onClick={()=>replaceLayout(guidedStarter(workspace,mission))}>Load starter</button> :
        inspecting && drawer?<button onClick={()=>setDrawer(undefined)}>Show canvas</button>:
        !active.check?.baseline && !blocked && !progress.attempt?.evidence && !drawer && boxes.length>0 && Panel && (finished || active.startInPanel) &&
        <button onClick={()=>setDrawer("requests")}>Open {course.panelLabel}</button>}
    </MissionCard>}
    {modes && !guided && <section className={s.modeIntro} aria-label={challengeMode?"Challenge goals":"Sandbox tools"}>
      <button aria-expanded={paletteOpen} onClick={()=>setPaletteOpen(!paletteOpen)}>{paletteOpen?"Hide components":"Add components"}</button>
      {challengeMode ? <><strong>{brief?.title}</strong><span>{brief?.seconds}s test · {brief?.goal} · Budget {limit}</span></>
        : <><strong>Sandbox</strong><span>Build freely. Send one request or run continuous traffic.</span></>}
      {!challengeMode && stats.receiverKey && !running && (!stats.elapsedMs || finished) &&
        <ReceiverChoice value={receiverKey} choose={key=>{
          setReceiverKey(key);
          if(!stats.elapsedMs){engine.setReceiverKey(key);show(engine.snapshot())}
        }}/>}
      {course && <ReviewConcepts id={course.id} pause={()=>run(false)}/>}
    </section>}
    {inlineGuide && dock}
    {guidedLoad && exercise && <section className={s.loadGuide} aria-label="Find the limit">
      <h2>Find the limit · Ticket sales open</h2>
      <DiagnosisPanel rule={exercise} state={diagnosis} controls={{context,running,respond,direct:true,startLoad}}/>
      {diagnosis?.recovered ? <div className={s.row}>
          {incident && repairCost(stats.metrics[incident.id].capacity)}
          <button onClick={()=>selectMission(mission+1)}>Next · Reuse a read →</button>
        </div>
        : diagnosis?.incident && diagnosis.answer===diagnosis.incident.id && <Repair
           preview={repairCost} id={diagnosis.incident.id} capacity={stats.metrics[diagnosis.incident.id].capacity} running={running}
           pause={()=>run(false)} apply={capacity=>{
             if(change({...design,boxes:boxes.map(b=>b.id===diagnosis.incident?.id?
               {...b,data:{spec:{...b.data.spec,config:{...b.data.spec.config,capacity}}}}:b)}))run(true);
           }}/>}
    </section>}
    {(focused || scenarioGuide) && active && course && <MissionTools course={course} index={mission}
      completed={completed.size} unavailable={unavailable} repairing={repairing} pause={()=>run(false)}>
      {boxes.length>3 && <button className={s.arrange} onClick={arrange}>{beforeArrange?"Undo arrange":"Arrange"}</button>}
      {scenarioGuide && !passed && earned.includes(active.id) && <small>Replay · Credit saved</small>}
    </MissionTools>}
    {scenarioGuide && trial && !!boxes.length && <section className={s.loadGuide} aria-label="Diagnose the system">
      <TrialPanel rule={trial} state={diagnosis} controls={{context,running,respond,direct:true}}/>
    </section>}
    {course && !focused && !scenarioGuide && (!modes||guided) && <LearningBar externalMode={modes} challengeMode={brief?{active:challengeMode,title:brief.title+" · "+brief.seconds+" s",enter:()=>{
      if(progression&&!challengeMode){setReturnStep(step);switchStep(brief.stage,false,true)}
      run(false);highlight(undefined);say("");setGuided(false);setChallengeMode(true);setDrawer("viral");
    }}:undefined} pause={()=>run(false)} firstJourney={firstJourney} compact={studio} expandGuide={!modes && studio && drawer && !diagnosing?()=>setDrawer(undefined):undefined}
      earned={earned} unavailable={unavailable} course={course} guided={guided} toggle={value=>{
      if(challengeMode){test.stop();if(progression)switchStep(returnStep,value);setChallengeMode(false);setDrawer(undefined);say("")}
      if(value!==guided && (course.missions[mission].exercise || course.missions[mission].trial)){
        run(false);
        update(old=>({...old,diagnosis:old.diagnosis?.recovered?old.diagnosis:undefined}));
      }
      if(value && course.firstBuild && mission<=2)setDrawer(undefined);
      if(value && (drawer==="tests" || drawer==="notes" || drawer==="viral"))setDrawer(undefined);
      setGuided(value);
    }} index={mission}
      controls={{context,running,respond,direct:studio,
        startLoad:guidedLoad && exercise ? ()=>{
          if(applyTraffic(exercise.demand)) run(true);
        }:undefined}}
      choose={selectMission} locked={!!progression&&running} progress={progress} advice={suggested && !("next" in suggested.action) ? suggested.title+". "+suggested.why : course.advise(context)}
      requests={studio?drawer==="requests":requests} showRequests={()=>studio?setDrawer("requests"):reveal(!requests)}/>}
    {!studio && planning}
    {progression && guided && <details className={s.resetInfo}>
      <summary>{running?"Pause to switch missions":"Switching missions resets live data"}</summary>
      {progression.note} Switching missions or resetting a run clears live data. Earned missions stay saved.
    </details>}
    {progression && !guided && !challengeMode && <section aria-label="Scenarios">
      <div className={s.steps}>
        {progression.steps.map(({title,detail},i)=><button key={title} aria-pressed={i===step}
          disabled={running} onClick={()=>switchStep(i)}>
          <span>{String(i+1).padStart(2,"0")}</span><span>{title}<small>{detail}</small></span>
        </button>)}
      </div>
      <small>{running?"Pause to switch scenarios. ":""}Switching resets the run. {progression.note}</small>
    </section>}
    {!studio && panels}
    {scenarioGuide && active?.check?.baseline && !!boxes.length &&
      <DeliveryReplay key={session} stats={stats} value={receiverKey} choose={setReceiverKey}
        editable={finished && !!progress.attempt?.baseline && !progress.attempt.evidence}
        worker={boxes.find(b=>b.data.spec.type==="worker")?.id}/>}
    <div className={s.work} data-delivery={!!active?.check?.baseline && !showInspector && !showPalette} data-editor={standalone} data-palette={showPalette} data-inspector={showInspector}>
      {showPalette && <aside className={s.palette}><h2>Components</h2>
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
      </aside>}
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
            if(inspecting && active){
              update(old=>inspectResult(old,active,n.id));
              if(n.id===progress.inspection?.node){pick(n.id);setDrawer(undefined)}
            }else if(verifyWire){
              if(course?.hasPath?.(context,n.id) && stats.metrics[n.id]?.online){
                setWireFeedback("");
                observe(design,stats,undefined,false,mission,false,false,true);
              }else setWireFeedback("Follow the app’s outgoing wire to the store that keeps the link.");
            }else if(diagnosing && diagnosis) respond(trial?diagnoseComponent(diagnosis,trial,n.data.spec):diagnose(diagnosis,n.id));
            else {pick(n.id);if(studio) inspector.current?.scrollTo({top:0})}
          }} onPaneClick={()=>pick("")}
          onEdgeClick={(_,edge)=>pick(edge.source)}>
          <Background gap={19} color="#334464"/><Controls showInteractive={false}/>
        </ReactFlow>
        {focused && !boxes.length && <div className={s.empty}>
          <Network size={37}/><h3>Your first request path</h3>
          <p>Visitors → App server → Database</p>
          <small>Tap the add button above or drag it here.</small>
        </div>}
        {!focused && !boxes.length && <div className={s.empty}><Network size={37}/><h3>Build your first request path</h3>
          <p>{guided && !emptyGuide?"Add components, then connect green outputs to blue inputs.":path.map(n=>components[n.type].label).join(" → ")}</p>
          <small>{emptyGuide?"Load the starter above to see how these components connect.":"Start with the traffic generator or load Starter."}</small></div>}
      </div>
      {showInspector && <aside ref={inspector} className={s.inspector}>
        <div className={s.row}><h2>Inspector</h2>{standalone && <button aria-label="Close inspector" onClick={()=>pick("")}><X size={14}/></button>}</div>
        {!!boxes.length && <select aria-label="Inspect component" value={chosen} onChange={e=>pick(e.target.value)}>
          <option value="">Choose component</option>
          {boxes.map(b=><option key={b.id}>{b.id}</option>)}
        </select>}
        {current && selectedType ? <>
          <div className={s.row}><b>{chosen}</b>{!metrics.group&&<button onClick={()=>remove(chosen)} aria-label={"Remove "+chosen}><Trash2 size={15}/></button>}</div>
          {counterControl && <label>Request counter
            <select value={counter??""} aria-label={"Request counter for "+chosen} onChange={e=>changeCounter(e.target.value)}>
              <option value="">{counter?"Disconnect counter":"Choose a counter"}</option>
              {limiterIds.map(id=><option key={id} value={id}>{id}</option>)}
            </select>
            <small>Choosing a different counter replaces this connection. Other servers keep theirs.</small>
          </label>}
          {challengeMode&&<div className={ws.insight}>
            {attempt?<><strong>Challenge · {attempt.done?"Last test":"Testing"}</strong>
              {extra?.done&&extra.node===chosen&&<p>{extra.tip}</p>}
              {current.type!=="traffic"&&<p>Peak input {fmt(attempt.peakIn[chosen])}/s · Capacity {fmt(metrics.capacity)}/s</p>}
              <p>Peak queue {fmt(extra?.peakBacklog[chosen]??metrics.peakQueue)} · Rejected {fmt(metrics.rejected)}</p>
              {current.type==="cache"&&<p>{fmt(metrics.hits)} hits skipped database reads · {fmt(metrics.misses)} misses</p>}
              {current.type!=="traffic"&&current.type!=="worker"&&attempt.peakIn[chosen]>metrics.capacity&&<p>At peak, work arrived faster than this component could process it. The excess waited or was rejected.</p>}
            </>:<p>Test this design to see where requests wait.</p>}
            {current.type==="traffic"&&<p>Traffic is fixed for every attempt. Switch to Sandbox to customize it.</p>}
          </div>}
          {(!challengeMode||current.type!=="traffic")&&<form key={"settings:"+chosen+":"+revision} onSubmit={e=>{
            e.preventDefault();
            const config=Object.fromEntries([...new FormData(e.currentTarget)].map(([k,v])=>[k,Number(v)]));
            const applied=change({...design,boxes:boxes.map(b=>b.id!==chosen?b:{...b,data:{spec:{...current,config}}})});
            const setting=decision?.setting;
            if(applied && active && setting && current.type===setting.kind &&
              config[setting.field] !== (current.config?.[setting.field]??selectedType.defaults[setting.field])){
              update(old=>chooseDesign(old,active,String(config[setting.field])));
            }
          }}>
            {([true,false] as const).map(primary=>{
              const keys=(Object.keys(selectedType.defaults) as (keyof Settings)[]).filter(k=>primary===(!challengeMode||!["delayMs","queueLimit"].includes(k)));
              const fields=keys.map(k=>(c.costs||challengeMode)&&current.type!=="traffic"&&k==="capacity"?
              <CostPreview key={k} node={current} total={provisionedUnits(graph(design).nodes,components)} limit={challengeMode?limit:budget}/>:<label key={k}>
              {selectedType.guide.settings[k]!.label}
              <input type="number" name={k} required min={k==="queueLimit"||k==="capacity"?0:1}
                max={k==="capacity"?20000:k==="ttlMs"?86400000:100000}
                defaultValue={current.config?.[k]??selectedType.defaults[k]}/>
            </label>);
              return primary?fields:keys.length?<details key="advanced"><summary>Advanced settings</summary>{fields}</details>:null;
            })}
            <div className={s.row}><button disabled={challengeMode&&test.busy}>Apply</button>{!challengeMode&&<button type="button" disabled={metrics.forcedDown} onClick={()=>{engine.setOnline(chosen,!metrics.online);highlight(undefined);revise(r=>r+1);show(engine.snapshot())}}>{metrics.forcedDown?"Outage":metrics.online?"Take offline":"Bring online"}</button>}</div>
          </form>}
          {c.databasePairs&&current.type==="database"&&<details key={"scaling:"+chosen+":"+mission} open={guided&&!!missionId&&["replica","shard"].includes(missionId)} className={s.storage}><summary>Replication and sharding</summary>
            <strong>{metrics.group?.role??"Scale this database"}</strong>
            {running?<small>Pause to change the layout.</small>:stats.pending>0?
              <button onClick={()=>advanceDatabase(5000)}>Drain requests · 5s</button>:<>
              {pairIds(chosen).length===1||metrics.group?.role.startsWith("Shard")?
                <button onClick={()=>scaleDatabase("replica")}>Add read replica</button>:null}
              {!metrics.group?.role.startsWith("Shard")&&<button onClick={()=>scaleDatabase("shard")}>Split into shards</button>}
              {metrics.group&&<button onClick={()=>scaleDatabase("single")}>Merge to one database</button>}
            </>}
            <small>{metrics.group?.role.startsWith("Shard")?
              "One owner per code. Even character sums go to A, odd to B. Try bay and summer.":
              metrics.group?"Writes go to the primary. Reads take turns unless you choose primary only. Cache hits skip both.":
              "A replica copies every link for reads. Shards divide links and writes. Both options add and wire a second database."}</small>
            {current.pair?.mode==="replica"&&<>
              <label>Reads<select value={current.pair.primaryOnly?"primary":"both"} onChange={e=>{
                const pair={...current.pair!,primaryOnly:e.target.value==="primary"};
                change({...design,boxes:boxes.map(b=>b.id!==chosen?b:{...b,data:{spec:{...current,pair}}})});
              }}><option value="both">Take turns</option><option value="primary">Primary only</option></select></label>
              <label>Copy delay<select value={current.pair.lagMs??3000} onChange={e=>{
                const pair={...current.pair!,lagMs:Number(e.target.value)};
                change({...design,boxes:boxes.map(b=>b.id!==chosen?b:{...b,data:{spec:{...current,pair}}})});
              }}>{[1,3,5].map(n=><option key={n} value={n*1000}>{n}s</option>)}</select></label>
            </>}
            {!challengeMode&&!!metrics.group?.pending&&<button disabled={running} onClick={()=>advanceDatabase(Math.max(1000,metrics.group!.remaining+100))}>Advance copy · {fmt(metrics.group.pending)} pending</button>}
          </details>}
          {insight && <div className={ws.insight}><strong>{insight.metric}</strong><p>{insight.tip}</p></div>}
          <button aria-haspopup="dialog" onClick={()=>setGuide({kind:current.type,instance:current})}>
            <BookOpen size={16}/>Component guide
          </button>
          {(!challengeMode||attempt)&&metrics.quota && <section className={s.storage} aria-label="Quota inspector">
            <strong>{fmt(metrics.quota.allowed)} allowed · {fmt(metrics.quota.denied)} limited</strong>
            {metrics.quota.last && <small>Last check · {metrics.quota.last.key} at {fmt(metrics.quota.last.ms)} ms · {metrics.quota.last.remaining} left</small>}
            <small>Changing the limit, window or bucket starts fresh allowances. Bucket size applies only to token mode.</small>
          </section>}
          {(!challengeMode||attempt)&&metrics.broker && <section className={s.storage} aria-label="Queue inspector">
            <strong>{fmt(metrics.broker.queued)} ready · {fmt(metrics.broker.active)} leased</strong>
            <small>Next · {metrics.broker.front??"Empty"}</small>
            <small>Peak depth {fmt(metrics.broker.peak)} · Waiting to retry {fmt(metrics.broker.waiting)}</small>
            <small>Oldest outstanding · {fmt(metrics.broker.oldestMs)} ms</small>
            <small>Delivered {fmt(metrics.broker.delivered)} · Dead letters {fmt(metrics.broker.dead)}</small>
          </section>}
          {(!challengeMode||attempt)&&current.type==="worker"&&<small>Effective rate {fmt(metrics.capacity)}/s · {metrics.inFlight} processing · {metrics.queued} prefetched</small>}
          {!challengeMode&&!exercise && (current.type==="object" || current.type==="database" || current.type==="cache") &&
            <StorageInspector key={"storage:"+chosen+":"+session} id={chosen} engine={engine} hop={hop} online={metrics.online} cache={current.type==="cache"} valueLabel={valueLabel??"Value"}/>}
          {!challengeMode&&exercise && (current.type==="object" || current.type==="database" || current.type==="cache") &&
            <StorageInspector key={"storage:"+chosen+":"+session} id={chosen} engine={engine} hop={hop} online={metrics.online} cache={current.type==="cache"} valueLabel={valueLabel??"Value"}/>}
          {selectedType.outputs.length>0 && (!counterControl || targets.length>0) && <label>Connect to
            <select value="" onChange={e=>connect(chosen,e.target.value)}>
              <option value="" disabled>{targets.length?"Choose target":"Add a target"}</option>
              {targets.map(b=><option key={b.id}>{b.id}</option>)}
            </select></label>}
          {wires.filter(w=>w.includes(chosen)&&!(counterControl&&w[0]===chosen&&w[1]===counter)&&!(chosen===w[0]&&pairIds(w[1]).indexOf(w[1])===1)).map(w=><button key={keyOf(w)} onClick={()=>change({...design,wires:wires.filter(v=>v[0]!==w[0]||!pairIds(w[1]).includes(v[1]))})}> {w[0]} → {pairIds(w[1]).join(" + ")} ×</button>)}
          {!challengeMode&&<><small>Utilization {fmt(metrics.utilization*100)}% · Peak queue {fmt(metrics.peakQueue)} · Rejected {fmt(metrics.rejected)}</small>
          {current.type==="cache"&&<small>{metrics.hits} hits · {metrics.misses} misses · {metrics.evictions} evictions</small>}</>}
        </> : <>
          {!studio && <><h3>{c.name}</h3><p>{guided && course?course.missions[mission].goal:description}</p></>}
          <small>{challengeMode?"Select a component to inspect test results and adjust capacity.":"Choose a component to set capacity, wire connections or simulate an outage."}</small>
          {challengeMode?<small>Open Test details for goals and hints.</small>:studio && guided?<small>{course?.panelLabel?"Open "+course.panelLabel+" below to inspect this scenario. Select a component here to see its metrics.":"Open Requests below to try a single action. Run sends background traffic."}</small>:guided?<small>{progression?"Choose Starter for the sample layout. Hide the panel to focus on wiring. Sandbox includes experiment notes.":"Choose Requests to send one action, or Run to generate traffic. Switch to Sandbox for the original experiments and resilience tests."}</small>:<><h3>Run target</h3>
          <p>{schedule?"Check the scenario goal above and compare the result after each change.":
            <>{c.goals.successFraction*100}% successful · p95 ≤ {c.goals.p95Ms} ms over {c.goals.durationMs/1000}s</>}</p></>}
        </>}
      </aside>}
    </div>
    <div hidden={(focused || emptyGuide) && !message} className={s.note} data-error={studio && !message && !!hop?.failure} role="status">{message || (challengeMode?(test.blocked??(test.changed&&test.result?"Design changed · retest to refresh the canvas.":test.busy?"Testing · "+(view.elapsedMs/1000)+" / "+brief?.seconds+" s":attempt?.done?attempt.met?"Passed · All goals met.":!attempt.budget.within?"Check the budget in Test details.":attempt.node?"Try again · Select "+attempt.node+" to inspect the result.":"Try again · Open Test details.":"Test your design, then select a component to see its results.")):undefined) || (studio && replayStatus) ||
      (studio && drawer && blocked?"Show mission to continue your diagnosis.":undefined) ||
      (lab==="pastebin" && pasteSuccess===stats && !running?"Latest paste request succeeded.":undefined) ||
      (failures.length?(lab==="pastebin"?"Since reset · ":"")+failures.map(([k,v])=>course?.failure?fmt(v)+" failed · "+course.failure(k):k+" × "+fmt(v)).join(" · "):
      !hasSource?"Add a traffic generator to enable Run.":running?"Live · Changes affect new work. Existing queues keep draining.":"Ready · Select a node to configure it. Click a wire to inspect its connections.")}</div>
    {!inlineGuide && dock}
  </div>;
}









