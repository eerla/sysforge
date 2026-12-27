import {createSimulation} from "./engine.ts";
import {components} from "./components.ts";
import {urlShortener} from "./challenges.ts";
import {Quota} from "./quota.ts";
import type {Request} from "./types.ts";

export const presets={
  viral:{rate:5000,capacity:2000},
  small:{rate:1500,capacity:1000}
};
export const modes={
  all:"Accept all", reject:"Rate limit", buffer:"Small queue", slow:"Backpressure"
};
export const senders={cooperative:"Wait for room",finite:"Only 2,000 places",ignore:"Ignore slowdown"};
export type Mode=keyof typeof modes;
export type Preset=keyof typeof presets;
export const burstSeconds=4;
export const bufferSize=2000;
export type Settings={rate:number;capacity:number;buffer:number;sender:keyof typeof senders};
export const defaults:Settings={...presets.viral,buffer:bufferSize,sender:"cooperative"};

type Intent={id:number;click:number};
type Sample=Intent & {sent:number|null;end:number;status:302|429|503|"dropped"};
const transitMs=1,appMs=3,cacheMs=1;

// Only traffic that passes the admission policy enters the app graph.
// Precompute releases because both the clock and snapshot() query rate().
function schedule(mode:Mode,{capacity,rate,sender}:Settings){
  const quota=new Quota();
  const policy={limit:capacity,windowMs:1000,burst:capacity/1000,capacity,delayMs:1,queueLimit:0};
  const fifo:Intent[]=[], admitted:Intent[]=[],released:number[]=[];
  let head=0,id=0,denied=0,dropped=0;
  let refused:Sample|undefined;
  const checkpoints=new Map<number,{denied:number;dropped:number;refused?:Sample}>();
  const paced=mode==="slow"&&sender!=="ignore";
  const slots=capacity/1000;
  const duration=burstSeconds*1000;
  for(let ms=0;ms<duration||head<fifo.length;ms++){
    const before=admitted.length;
    const target=Math.floor(Math.min(ms+1,duration)*rate/1000);
    while(id<target){
      const intent={id:++id,click:ms};
      if(paced){
        // Reserve this tick's available starts before bounding the waiting line.
        if(sender==="finite"&&fifo.length-head>=bufferSize+slots){
          dropped++;
          refused={...intent,sent:null,end:ms,status:"dropped"};
        }else fifo.push(intent);
      }else if(mode==="reject"&&!quota.check("summer",ms,"token",policy).allowed){
        denied++;
        refused={...intent,sent:ms,end:ms,status:429};
      }else admitted.push(intent);
    }
    for(let i=0;i<slots&&head<fifo.length;i++)admitted.push(fifo[head++]);
    released.push(admitted.length-before);
    if((ms+1)%1000===0&&ms<duration)checkpoints.set((ms+1)/1000,{denied,dropped,refused});
  }
  return {admitted,released,checkpoints};
}

export function createBurst(mode:Mode,preset:Preset,overrides:Partial<Settings>={}){
  const settings={...defaults,...presets[preset],...overrides};
  const {rate,capacity,buffer,sender}=settings;
  if(!Number.isInteger(rate)||rate<1||rate>6000||capacity<1000||capacity>5000||capacity%1000!==0||
    !Number.isInteger(buffer)||buffer<0)throw new Error("Unsupported traffic or capacity");
  const intended=rate*burstSeconds;
  const queueLimit=mode==="buffer"?buffer:mode==="all"?intended:0;
  const {admitted,released,checkpoints}=schedule(mode,settings);
  const byRequest=new WeakMap<Request,Intent>();
  let totalWait=0,totalSender=0,lastEnd=0;
  let success:Sample|undefined,overflowSample:Sample|undefined;
  let priorReplies=0,priorFailures=0;
  const simulation=createSimulation({...urlShortener,
    nodes:[
      {id:"sender",type:"traffic",config:{capacity:1000,delayMs:transitMs}},
      {id:"app",type:"app",config:{capacity,queueLimit,delayMs:appMs}},
      {id:"cache",type:"cache",seed:{summer:"https://example.com/beach"},config:{ttlMs:30000,delayMs:cacheMs}}
    ],
    edges:[["sender","app"],["app","cache"]],
    generate:(sequence)=>{
      const request={type:"redirect",key:"summer"};
      byRequest.set(request,admitted[sequence]);
      return request;
    },
    schedule:{stopMs:released.length,endMs:released.length,rate:(kind,ms)=>kind==="traffic"?(released[ms]??0):1}
  },components,{onFinish(request,result,sent,end){
    const intent=byRequest.get(request)!;
    lastEnd=Math.max(lastEnd,end);
    if(!result.ok){
      overflowSample={...intent,sent,end,status:503};
      return;
    }
    totalWait+=end-intent.click;
    totalSender+=sent-intent.click;
    success={...intent,sent,end,status:302};
  }});
  let snapshot=simulation.snapshot();
  function view(){
    const second=snapshot.elapsedMs/1000;
    const queue=snapshot.metrics.app.backlog;
    const offered=Math.min(intended,second*rate);
    const {denied,dropped,refused}=checkpoints.get(Math.min(second,burstSeconds))??{denied:0,dropped:0};
    const submitted=snapshot.arrivals+denied;
    const held=offered-submitted-dropped;
    const failures=denied+snapshot.failures;
    const finished=snapshot.successes;
    const done=offered===intended&&!held&&!snapshot.pending;
    return {mode,preset,rate,capacity,buffer,sender,intended,offered,held,submitted,queue,denied,dropped,
      overflow:snapshot.failures,rejected:failures,finished,active:snapshot.pending-queue,second,
      replies:finished-priorReplies,errors:failures-priorFailures,
      mean:finished?totalWait/finished:null,senderMean:finished?totalSender/finished:null,
      completionMs:done?Math.max(lastEnd,refused?.end??0):null,done,success,refusal:refused??overflowSample};
  }
  return {view,tick(){
    const last=view();
    if(last.done)return last;
    priorReplies=last.finished;
    priorFailures=last.rejected;
    snapshot=simulation.advance(1000);
    return view();
  }};
}
export type Frame=ReturnType<ReturnType<typeof createBurst>["view"]>;

export function example(f:Frame,sample=f.refusal??f.success):{node:string;label:string;error?:boolean}[]{
  if(!sample)return [];
  const {click,sent,end,status,id}=sample;
  const first={node:"sender",label:"Visitor #"+id+" opens /summer at "+click+" ms."};
  if(sent===null)return [first,{node:"sender",error:true,label:"Sender full. This click was lost before submission. The app never saw it."}];
  if(status!==302){
    const reason=status===429?"429 · Too many requests. The limiter refuses this click.":"503 · No waiting place is available at the service.";
    return [first,{node:"entry",error:true,label:reason},
      {node:"sender",error:true,label:status+" · Visitor #"+id+" gets an error. The app never processed this click."}];
  }
  const path=[first];
  if(sent>click)path.push(
    {node:"sender",label:"The sender waits "+(sent-click)+" ms before submitting this click."},
    {node:"entry",label:"A slot opens. Flow control sends permission to the sender."},
    {node:"sender",label:"Permission received. Submit at "+sent+" ms."});
  // Here every successful route is a warm lookup with fixed service times.
  const wait=end-sent-transitMs-appMs-cacheMs;
  path.push({node:"entry",label:wait>0?"This request joins the service line for "+wait+" ms.":"The service has room. No waiting in line."});
  if(wait>0)path.push({node:"entry",label:"The requests ahead have started. It’s our turn."});
  return [...path,{node:"app",label:"The app finds /beach in the warm cache."},
    {node:"entry",label:"The app sends the redirect back."},
    {node:"sender",label:"302 · Visitor #"+id+" gets /beach after "+(end-click)+" ms, including "+(sent-click)+" ms at the sender."}];
}
