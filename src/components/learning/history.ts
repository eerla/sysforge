"use client";

import {measureAction} from "./analytics";
import {labFor} from "@/simulation/engineering";
import {useEffect,useSyncExternalStore} from "react";

const storageKey="sysforge.missions.v1";
const event="sysforge-missions";
function subscribe(fn:()=>void){
  window.addEventListener("storage",fn);
  window.addEventListener(event,fn);
  return ()=>{window.removeEventListener("storage",fn);window.removeEventListener(event,fn)};
}
function read(){
  try{return localStorage.getItem(storageKey)??"{}"}catch{return ""}
}
function decode(raw:string):Record<string,string[]>{
  try{
    const records=JSON.parse(raw);
    const clean=Object.fromEntries(Object.entries(records).filter((entry):entry is [string,string[]]=>Array.isArray(entry[1])&&entry[1].every(id=>typeof id==="string")));
    for(const [old,id] of [["pastebin-1","pastebin"],["crawler-1","web-crawler"]]){
      if(clean[old]) clean[id]=[...new Set([...(clean[id]??[]),...clean[old]])];
    }
    return clean;
  }catch{return {}}
}
let failed=false;
const empty:string[]=[];
export function useHistory(id?:string,done:string[]=empty){
  const raw=useSyncExternalStore(subscribe,read,()=>"{}");
  const error=useSyncExternalStore(subscribe,()=>failed,()=>false);
  const key=JSON.stringify(done);
  useEffect(()=>{
    if(!id||key==="[]") return;
    const records=decode(read());
    const previous=records[id]??[];
    const combined=[...new Set([...previous,...JSON.parse(key)])];
    if(combined.length===previous.length) return;
    try{
      delete records[id];
      localStorage.setItem(storageKey,JSON.stringify({...records,[id]:combined}));
      failed=false;
      const lab=labFor(id);
      if(lab)for(const mission of combined){
        if(!previous.includes(mission))measureAction({name:"mission_completed",lab,mission});
      }
    }catch{failed=true}
    window.dispatchEvent(new Event(event));
  },[id,key]);
  return {records:decode(raw),unavailable:!raw||error};
}
