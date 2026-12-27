import {shardIndex} from "./databaseGroups.ts";
import {createSimulation} from "./engine.ts";
import {components} from "./components.ts";
import {urlShortener} from "./challenges.ts";

export type Layout="single"|"owner"|"code";
export type Work="reads"|"hot"|"writes";
export type Shard="A"|"B";
export const limit=components.database.defaults.capacity;
export const links=Array.from({length:100},(_,i)=>{
  const key=i===0?"summer":i===1?"bay":"link-"+String(i-2).padStart(2,"0");
  return {key,owner:i<80?"Maya":"Leo",id:i<80?2:3,value:i===0?"/beach":"/"+key+"-guide"};
});
export type LinkRow=typeof links[number];

// A small, inspectable hash for the ASCII short codes in this experiment.
function sum(key:string){
  return Array.from(key).reduce((n,c)=>n+c.charCodeAt(0),0);
}
export function route(row:LinkRow,layout:Layout):Shard{
  if(layout==="single")return "A";
  return (layout==="owner"?row.id:shardIndex(row.key))%2===0?"A":"B";
}
export function explain(row:LinkRow,layout:Layout){
  if(layout==="single")return "All links live in database A.";
  const rule=layout==="owner"?row.owner+" has owner ID "+row.id:"/"+row.key+" has a letter and digit code sum of "+sum(row.key);
  return rule+". "+(route(row,layout)==="A"?"Even → shard A.":"Odd → shard B.");
}

export function requests(work:Work){
  return Array.from({length:1600},(_,i)=>links[work==="hot"?
    (i%5===4?1+Math.floor(i/5)%99:0):i%links.length]);
}

function store(rows:LinkRow[],traffic:LinkRow[]=[],writes=false){
  return createSimulation({...urlShortener,nodes:[
    {id:"source",type:"traffic",config:{capacity:traffic.length||1000}},
    {id:"router",type:"app",config:{capacity:3000}},
    {id:"db",type:"database",seed:Object.fromEntries(rows.map(r=>[r.key,r.value]))}
  ],edges:[["source","router"],["router","db"]],
  generate(i){
    const {key,value}=traffic[i];
    return writes?{type:"update",key,value,strategy:"database"}:{type:"redirect",key};
  }},components);
}

// Partition one fixed request list, then pace each shard's portion evenly over one second.
// Benchmark writes are isolated from the visitor's editable records.
export function sample(layout:Layout,work:Work,rows=links){
  const batch=requests(work);
  const ids:Shard[]=layout==="single"?["A"]:["A","B"];
  const shards=ids.map(id=>{
    const records=rows.filter(r=>route(r,layout)===id);
    const traffic=batch.filter(r=>route(r,layout)===id);
    const sim=store(records,traffic,work==="writes");
    const {arrivals,successes,failures,pending,metrics}=sim.advance(1000);
    return {id,records,arrivals,successes,failures,pending,backlog:metrics.db.backlog,
      busy:Math.round(metrics.db.utilization*100)};
  });
  return {shards,replies:shards.reduce((n,r)=>n+r.successes,0),
    backlog:shards.reduce((n,r)=>n+r.backlog,0)};
}

export type Frame={node:string;label:string;rows:LinkRow[]};
export function trace(rows:LinkRow[],layout:Layout,row:LinkRow,edit:boolean):Frame[]{
  const id=route(row,layout);
  const sim=store(rows.filter(r=>route(r,layout)===id));
  const value=row.value==="/mountains"?"/beach":"/mountains";
  const request=edit?{type:"update",key:row.key,value,strategy:"database"}:{type:"redirect",key:row.key};
  const result=sim.send("source",request).result;
  if(!result?.ok)throw Error("No record on the selected shard");
  const answer=edit?sim.contents("db").find(r=>r.key===row.key)?.value:result.value;
  if(!answer)throw Error("Missing destination");
  const after=edit?rows.map(r=>r.key===row.key?{...r,value:answer}:r):rows;
  return [
    {node:"visitor",label:(edit?"Change":"Open")+" /"+row.key+(edit?" to "+value:"")+". Which database owns it?",rows},
    {node:"router",label:explain(row,layout),rows},
    {node:id,label:"Database "+id+(edit?" saved ":" found ")+"/"+row.key+" → "+answer+".",rows:after},
    {node:"router",label:"Only database "+id+" handled this "+(edit?"write.":"read."),rows:after},
    {node:"visitor",label:(edit?"Saved":"302 redirect")+" · /"+row.key+" → "+answer+" via "+id+".",rows:after}
  ];
}
