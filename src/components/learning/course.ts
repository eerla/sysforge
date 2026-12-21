import type {createSimulation,Trace} from "../../simulation/engine";
import type {Instance,Kind,Request} from "../../simulation/types";
import type {ConceptId} from "./concepts";
import type {Diagnosis,QueueExercise,Trial} from "./diagnosis";

type Stats=ReturnType<ReturnType<typeof createSimulation>["snapshot"]>;
export type Context={stage?:number;nodes:Instance[];edges:[string,string][];stats:Stats;guided?:boolean;tick?:boolean};
export type Attempt={request:Request;trace:Trace};
export type Progress={done:string[];facts:Record<string,string>;diagnosis?:Diagnosis};
export type Mission={
  id:string;title:string;goal:string;concept:ConceptId;
  hints:[string,string,string];lesson:string;
  add?:Kind[];
  exercise?:QueueExercise;
  trial?:Trial;
};
export type Course={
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

