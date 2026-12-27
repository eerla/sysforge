import {createSimulation} from "./engine.ts";
import {components} from "./components.ts";
import {urlShortener} from "./challenges.ts";

export const capacity=components.database.defaults.capacity;
export type Site="primary"|"replica";
export type Delay=0|3;
const key="summer";

// Manual requests can enter on every millisecond tick. Only burst tests throttle arrivals.
function database(destination:string,rate=1000){
  return createSimulation({...urlShortener,nodes:[
    {id:"reader",type:"traffic",config:{capacity:rate}},
    {id:"api",type:"app",config:{capacity:3000}},
    {id:"db",type:"database",seed:{summer:destination}}
  ],edges:[["reader","api"],["api","db"]],generate:()=>({type:"redirect",key})
  },components);
}

// Isolated one-second traffic samples never advance the learner's copy clock.
export function burst(rate:number){
  const {arrivals,successes,metrics,pending,failures}=database("/beach",rate).advance(1000);
  return {arrivals,successes,pending,failures,waiting:metrics.db.backlog,utilization:metrics.db.utilization};
}

type RecordVersion={version:number;value:string};
type Change=RecordVersion & {due:number;sent:number};
type Receipt={version:number;confirmed:boolean;primaryMs:number;waitMs:number};
export type Frame={
  node:Site|"visitor"; label:string; primary:RecordVersion; replica?:RecordVersion;
  now:number; pending:Change[]; stale?:boolean; error?:boolean; answer?:string;
  reads:Record<Site,number>; receipt?:Receipt;
};

export function createReplication(){
  const primary=database("/beach");
  let replica:ReturnType<typeof database>|undefined;
  let version=1,copied=0,now=0;
  let receipt:Receipt|undefined;
  let turn:Site="primary";
  const pending:Change[]=[];
  const reads={primary:0,replica:0};
  const value=(db:typeof primary)=>db.contents("db")[0].value;
  function frame(node:Frame["node"],label:string):Frame{
    return {node,label,primary:{version,value:value(primary)},
      replica:replica?{version:copied,value:value(replica)}:undefined,
      now,receipt,pending:pending.slice(),reads:{...reads}};
  }
  function add(){
    if(replica)throw Error("Replica already exists");
    const start=frame("primary","Start with a snapshot of the primary. Copy /summer and its destination.");
    replica=database(value(primary));
    copied=version;
    return [start,frame("replica","Both databases can now answer reads. Change the destination and see which copy knows first.")];
  }
  function store(db:typeof primary,destination:string){
    const trace=db.send("reader",{type:"update",key,value:destination,strategy:"database"});
    if(!trace.result?.ok)throw Error("Update failed");
    return trace.elapsedMs;
  }
  function apply(frames:Frame[]){
    while(replica&&pending.length&&pending[0].due<=now){
      const change=pending.shift()!;
      store(replica,change.value);
      copied=change.version;
      if(receipt&&!receipt.confirmed&&receipt.version===copied){
        receipt={...receipt,confirmed:true,waitMs:1000*(now-change.sent)};
        frames.push(frame("replica","The replica has applied version "+copied+". Both copies agree."));
        frames.push(frame("visitor","Save confirmed after both databases updated. Open /summer twice to check."));
        continue;
      }
      frames.push(frame("replica","Applied version "+copied+". "+(copied===version?"Both copies agree. Try reading again.":"Another update is still on its way.")));
    }
    return frames;
  }
  function write(delay:Delay,wait=false){
    if(receipt&&!receipt.confirmed)throw Error("Previous save still waiting");
    const destination=value(primary)==="/beach"?"/mountains":"/beach";
    const start=frame("visitor","Change /summer to "+destination+". Writes always go to the primary.");
    const primaryMs=store(primary,destination);
    version++;
    receipt={version,primaryMs,confirmed:!replica||!wait,waitMs:0};
    // Keep application ordered even if a later write has a shorter delay.
    if(replica)pending.push({sent:now,version,value:destination,due:Math.max(now+delay,pending.at(-1)?.due??now)});
    return apply([start,frame("primary",!receipt.confirmed?"Primary updated. Advance the clock to let the replica catch up before confirming.":"Saved "+destination+". "+(!replica?"Add a replica to copy this version.":
      pending[0].due===now?"Copying immediately.":"Open /summer twice before advancing time. Do both visitors land in the same place?"))]);
  }
  function advance(){
    now++;
    return apply([frame("primary",pending[0]?.due===now?"The update is ready. Send it to the replica.":"One second passed. The copy is still behind.")]);
  }
  function read(site:Site){
    const db=site==="primary"?primary:replica;
    if(!db)throw Error("Add a replica first");
    const start=frame("visitor","Open /summer using the "+site+".");
    const result=db.send("reader",{type:"redirect",key}).result;
    const answer=result?.ok?result.value:undefined;
    if(!answer)throw Error("Read failed");
    reads[site]++;
    const stale=site==="replica"&&copied<version;
    return [start,frame(site,"The "+site+" found "+answer+"."),
      {...frame("visitor",stale?"Stale read. The replica answered successfully from an older version. Read the primary or advance time.":
        "Fresh read. The "+site+" returned the latest destination."),answer,stale}];
  }
  function open(shared:boolean){
    const site=shared&&replica?turn:"primary";
    if(shared&&replica)turn=site==="primary"?"replica":"primary";
    return read(site);
  }
  return {initial:frame("visitor","One indexed database still has a limit. Add a read replica to share the traffic."),add,write,read,open,advance};
}
