import {useId,useRef,type ReactNode} from "react";
import {Activity,BookOpen,Calculator,ChevronDown,GitCompareArrows,Send,ShieldCheck,Trophy} from "lucide-react";
import s from "./workspace.module.css";

const tools=[
  {id:"viral",label:"Test details",icon:Trophy},
  {id:"requests",label:"Requests",icon:Send},
  {id:"metrics",label:"Metrics",icon:Activity},
  {id:"compare",label:"Compare",icon:GitCompareArrows},
  {id:"estimate",label:"Estimate",icon:Calculator},
  {id:"notes",label:"Experiments",icon:BookOpen},
  {id:"tests",label:"Resilience",icon:ShieldCheck}
] as const;
export type Tool=(typeof tools)[number]["id"];

type Props={
  inlineGuide?:boolean;
  panelLabel?:string; active?:Tool; choose:(tool?:Tool)=>void; available:Tool[];
  controls:ReactNode; children:ReactNode; running:boolean;
  failureHistory?:"earlier"|"total";testSummary?:string;limited?:string; throughput:string;waiting:string;errors:string;
};

export function WorkspaceDock({inlineGuide,failureHistory,testSummary,panelLabel,active,choose,available,controls,children,running,throughput,waiting,errors,limited}:Props){
  const id=useId();
  const panel=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement|null>(null);
  function close(){
    choose();
    trigger.current?.focus({preventScroll:true});
  }
  return <section className={s.dock} data-inline={inlineGuide} aria-label={inlineGuide?"Guided request":"Simulation controls"} onKeyDown={e=>{
    if(active && e.key==="Escape" && !(e.target as HTMLElement).closest("dialog")){e.stopPropagation();close()}
  }}>
    <div className={s.toolbar} data-dev={process.env.NODE_ENV==="development"}>
      <div className={s.controls}>{controls}</div>
      {testSummary!==""&&<div className={s.summary} data-running={running}>
        {testSummary?<span>{testSummary}</span>:<><span title="Successful requests per second">{throughput}/s</span>
        <span data-warn={waiting!=="0"}>{waiting} waiting</span>
        {limited && <span title="Intentional HTTP 429 responses">{limited} limited</span>}
        <span data-warn={errors!=="0" && failureHistory!=="earlier"} title={failureHistory?"All failed requests since the last reset":undefined}>
          {errors} {failureHistory==="earlier" && errors!=="0"?"failed earlier":failureHistory?"failed since reset":"failed"}
        </span></>}
      </div>}
      <div className={s.tabs}>
        {tools.filter(t=>available.includes(t.id)).map(({id:key,label,icon:Icon})=>
          <button key={key} aria-controls={id} aria-expanded={active===key}
            onClick={event=>{
              trigger.current=event.currentTarget;
              choose(active===key?undefined:key);
              if(panel.current) panel.current.scrollTop=0;
            }}><Icon size={15}/>{key==="requests" && panelLabel?panelLabel:label}</button>)}
      </div>
      {active && <button className={s.close} aria-label="Collapse drawer" onClick={close}><ChevronDown size={18}/></button>}
    </div>
    <div id={id} ref={panel} className={s.drawer} hidden={!active} role="region" aria-label={active==="requests" && panelLabel?panelLabel:tools.find(t=>t.id===active)?.label}>
      {children}
    </div>
  </section>;
}
