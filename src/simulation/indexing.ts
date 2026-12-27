import {createSimulation} from "./engine.ts";
import {components} from "./components.ts";
import {urlShortener} from "./challenges.ts";

export const sizes=[12,100,10000] as const;
export type Size=typeof sizes[number];
type Row={key:string;value:string};
type Entry={key:string;row:number};
const names=["bay","wave","dune","winter","hike","coast","train","cafe","tea","lake","bike"];
const fmt=(n:number)=>n.toLocaleString("en-US");

function seed(size:Size){
  const data:Record<string,string>={};
  for(let i=0;i<size-1;i++){
    const key=names[i]??((i%3===0?"trail":"lake")+"-"+String(i).padStart(4,"0"));
    data[key]="https://example.com/"+key+"-guide";
  }
  data.summer="https://example.com/beach";
  return data;
}

export type Step={
  node:"table"|"index"; label:string; position:number; low:number; high:number;
  comparisons:number; reads:number; found:boolean;
};

// A sorted directory of key/row pairs. Each probe narrows the half-open range.
function locate(index:Entry[],target:string){
  let low=0,high=index.length;
  const steps:Step[]=[];
  while(low<high){
    const position=Math.floor((low+high)/2);
    const {key,row}=index[position];
    const found=target===key;
    const label=found?"Found /"+target+" in the index. Follow its pointer to row "+fmt(row+1)+".":
      "/"+target+" comes "+(target<key?"before":"after")+" /"+key+". Skip this entry and everything "+(target<key?"after":"before")+" it.";
    steps.push({node:"index",label,position,low,high,comparisons:steps.length+1,reads:0,found});
    if(found)return {position,steps,row};
    if(target<key)high=position;
    else low=position+1;
  }
  return {position:low,steps,row:undefined};
}

export function createIndexLab(size:Size){
  const sim=createSimulation({...urlShortener,nodes:[
    {id:"visitor",type:"traffic"},{id:"app",type:"app"},
    {id:"db",type:"database",seed:seed(size)}
  ],edges:[["visitor","app"],["app","db"]]},components);
  let rows:Row[]=sim.contents("db");
  let directory:Entry[]=[];
  function view(){return {rows,directory,indexed:directory.length>0};}
  function useIndex(enabled:boolean){
    directory=enabled?rows.map(({key},row)=>({key,row})).sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0):[];
    return view();
  }
  function find(target:string){
    const indexed=directory.length>0;
    const steps:Step[]=[];
    let row:number|undefined;
    if(indexed){
      const search=locate(directory,target);
      steps.push(...search.steps);
      row=search.row;
      if(row!==undefined)steps.push({node:"table",position:row,low:0,high:rows.length,
        comparisons:steps.length,reads:1,found:true,label:"Read the destination from row "+fmt(row+1)+"."});
    }else{
      // Count every comparison. Batch the middle of long scans for playback.
      const stride=Math.ceil(rows.length/10);
      let previous=0;
      for(let i=0;i<rows.length;i++){
        const found=rows[i].key===target;
        const count=i+1;
        if(found||count<=3||rows.length<=12||count%stride===0||count===rows.length){
          const label=found?"Found /"+target+" in row "+fmt(count)+".":
            "Row "+fmt(count)+" has /"+rows[i].key+". Keep looking.";
          steps.push({node:"table",position:i,low:0,high:rows.length,comparisons:count,reads:count,found,
            label:(count-previous>1?"Checked "+fmt(count-previous)+" more rows. ":"")+label});
          previous=count;
        }
        if(found){row=i;break;}
      }
    }
    const last=steps[steps.length-1];
    if(row===undefined)last.label=indexed?"No matching index entries remain.":"Reached the end of the table without a match.";
    const result=sim.send("visitor",{type:"redirect",key:target}).result;
    const value=row===undefined?undefined:rows[row].value;
    if(!result||result.ok!==(row!==undefined)||(result.ok&&value!==result.value))
      throw new Error("Search disagrees with the stored destination");
    return {target,indexed,steps,row,value,comparisons:last.comparisons,reads:last.reads};
  }
  function insert(key:string){
    const value="https://example.com/"+key+"-guide";
    const result=sim.send("visitor",{type:"create",key,value}).result;
    if(!result?.ok)throw new Error("Could not create link");
    const row=rows.length;
    rows=sim.contents("db");
    const search=directory.length?locate(directory,key):null;
    const moved=search?directory.length-search.position:0;
    if(search){
      directory=directory.slice();
      directory.splice(search.position,0,{key,row});
    }
    return {key,row,probes:search?.steps??[],position:search?.position,comparisons:search?.steps.length??0,moved};
  }
  return {view,useIndex,find,insert};
}
export type Search=ReturnType<ReturnType<typeof createIndexLab>["find"]>;

type Lab=ReturnType<typeof createIndexLab>;
type View=ReturnType<Lab["view"]>;
export type Frame=Step & {entries?:(Entry|null)[]; focusRow?:number; shifted?:number};
function frame(label:string,entries:Frame["entries"],focusRow?:number,position=-1):Frame{
  return {label,entries,focusRow,position,node:position<0?"table":"index",
    low:0,high:entries?.length??0,comparisons:0,reads:0,found:false};
}

export function buildFrames({directory,rows}:View){
  const frames=[frame("Copy each short code and its row number. Leave the destinations in the table.",[])];
  const batch=Math.ceil(rows.length/12);
  for(let start=0;start<rows.length;start+=batch){
    const count=Math.min(rows.length,start+batch);
    const entries=directory.filter(e=>e.row<count);
    const position=entries.findIndex(e=>e.row===count-1);
    frames.push({...frame("Filed "+fmt(count)+" of "+fmt(rows.length)+" codes alphabetically. /"+rows[count-1].key+
      " points to row "+fmt(count)+".",entries,count-1,position),reads:count});
  }
  frames.push({...frame("Index ready. The table stayed in its original order. Try the same search again.",directory),reads:rows.length});
  return frames;
}

export function writeFrames(before:View,write:ReturnType<Lab["insert"]>){
  const {key,row,position,probes,moved,comparisons}=write;
  const frames=[frame("Append /"+key+" and its destination to row "+fmt(row+1)+".",before.directory,row)];
  if(position!==undefined){
    for(const probe of probes)frames.push({...probe,entries:before.directory,focusRow:row,label:"Find a slot. "+probe.label});
    const entries:(Entry|null)[]=[...before.directory,null];
    const batch=Math.ceil(moved/5);
    for(let end=row;end>position;){
      const start=Math.max(position,end-batch);
      entries.copyWithin(start+1,start,end);
      entries[start]=null;
      frames.push({...frame("Shift "+fmt(end-start)+(end-start===1?" entry":" entries")+" down one slot to make room for /"+key+".",entries.slice(),row,start+1),
        shifted:row-start,comparisons});
      end=start;
    }
  }
  frames.push({...frame(position===undefined?"Row saved. No index to maintain.":
    "Added /"+key+" → row "+fmt(row+1)+" in slot "+fmt(position+1)+".",undefined,row,position),comparisons,shifted:moved});
  return frames;
}

// Compare the same data without sending another request or writing a second link.
export function costs(rows:Row[],key:string){
  const entries=rows.map(({key},row)=>({key,row})).sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
  const {row,steps,position}=locate(entries,key);
  const encoder=new TextEncoder();
  const bytes=(text:string)=>encoder.encode(text).length;
  const table=rows.reduce((sum,r)=>sum+bytes(r.key)+bytes(r.value),0);
  const extra=entries.reduce((sum,e)=>sum+bytes(e.key)+4,0);
  const prior=entries.slice();
  if(row!==undefined)prior.splice(position,1);
  return {table,extra,scan:row===undefined?rows.length:row+1,checks:steps.length,
    reads:row===undefined?0:1,writeChecks:locate(prior,key).steps.length,moves:prior.length-position};
}
