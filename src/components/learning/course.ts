import type {RunCheck,RunAttempt} from "./completion";
import type {createSimulation,Trace,Copy} from "../../simulation/engine";
import type {Instance,Kind,Request} from "../../simulation/types";
import type {ConceptId} from "./concepts";
import type {Diagnosis,QueueExercise,Trial} from "./diagnosis";

type Stats=ReturnType<ReturnType<typeof createSimulation>["snapshot"]>;
export type Context={stage?:number;nodes:Instance[];edges:[string,string][];stats:Stats;guided?:boolean;tick?:boolean};
export type Attempt={request:Request;trace:Trace};
export type Progress={inspection?:{mission:string;node:string;retry?:boolean};attempt?:RunAttempt;done:string[];facts:Record<string,string>;diagnosis?:Diagnosis};
export type Mission={
  id:string;title:string;goal:string;concept:ConceptId;
  hints:[string,string,string];lesson:string;
  add?:Kind[];
  startInPanel?:boolean;
  investigate?:(facts:Progress["facts"])=>string;
  inspectResult?:{question:string;hint:string};
  check?:RunCheck;
  requiresConnection?:boolean;
  exercise?:QueueExercise;
  trial?:Trial;
};
export type BuildStep = {step:number;title:string;detail:string} & (
  | {add:Kind}
  | {connect:[string,string]}
  | {ready:true}
);

export type GuideAction =
  | {add:Kind} | {connect:[string,string]} | {disconnect:[string,string]}
  | {online:string;value:boolean} | {scale:string;mode:"replica"|"shard"}
  | {request:"create"|"redirect"|"update"|"invalidate";strategy?:"database"|"invalidate";key:string;value?:string}
  | {wait:number} | {next:true} | {tools:true} | {pause:true};
export type Task={alternative?:{label:string;action:GuideAction};title:string;why:string;label:string;action:GuideAction};
export type GuideState=Context & {progress:Progress;mission:string;running:boolean;keys:string[];copies:(key:string)=>Copy[]};

export type Course={
  milestones?:{title:string;start:number}[];
  finalChallenge?:string;
  nextTask?:(state:GuideState)=>Task;
  hasPath?:(context:Context,store?:string)=>boolean;
  firstBuild?:(context:Context)=>BuildStep|undefined;
  coach?:(c:Context,node:Instance,progress:Progress)=>{metric:string;tip:string};
  id:string;
  missions:Mission[];
  panelLabel?:string;
  observe:(previous:Progress,context:Context,event?:Attempt)=>Progress;
  advise:(context:Context)=>string;
  failure?:(reason:string)=>string;
};

export function initial():Progress{return {done:[],facts:{}}}
export function dependencies(c:Context,id:string,kind:Kind){
  return c.nodes.filter(n=>n.type===kind && c.edges.some(([a,b])=>a===id && b===n.id));
}

