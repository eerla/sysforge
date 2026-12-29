// One browser-local window shared by tabs. The transport attaches a temporary anonymous ID.
export const idleMs = 30 * 60 * 1000;
type Cohort = "first" | "returning";
export type Source = "hero" | "demo" | "practice" | "other" | "direct";
export type Action =
  | {name:"visit" | "home_viewed" | "demo_surge_clicked" | "demo_recovered" | "demo_cta_clicked" | "feedback_clicked"}
  | {name:"lab_opened";lab:string;source:Source}
  | {name:"sandbox_entered" | "challenge_entered";lab:string}
  | {name:"mission_started" | "mission_completed" | "hint_requested" | "solution_revealed";lab:string;mission:string};

type WindowState = {last:number; cohort:Cohort; seen:string[]; sources:Record<string,Source>};
export type FunnelEvent = {name:string; data:Record<string,string>};

export function advanceFunnel(previous:WindowState | null, action:Action, now:number, priorProgress=false){
  const events:FunnelEvent[]=[];
  const fresh=!previous || now-previous.last>=idleMs || now<previous.last;
  const state:WindowState=fresh
    ? {last:now,cohort:previous || priorProgress?"returning":"first",seen:[],sources:{}}
    : {...previous,last:now,seen:[...previous.seen],sources:{...previous.sources}};
  function once(name:string,props:Record<string,string>={},key=name){
    if(state.seen.includes(key))return;
    state.seen.push(key);
    events.push({name,data:{cohort:state.cohort,...props}});
  }
  once("session_started");
  if(action.name==="visit")return {state,events};
  if("lab" in action){
    const {lab,name}=action;
    if(name==="lab_opened")state.sources[lab]??=action.source;
    const source=state.sources[lab]??"direct";
    const mission="mission" in action?action.mission:"";
    const props={lab,source};
    if(name==="lab_opened")once("first_lab_opened",props);
    if(name==="mission_started")once("first_mission_started",{...props,mission});
    once(name,mission?{...props,mission}:props,[name,lab,mission].join("/"));
    if(name==="mission_completed"){
      once("session_activated",{...props,mission});
    }
  }else once(action.name);
  return {state,events};
}
