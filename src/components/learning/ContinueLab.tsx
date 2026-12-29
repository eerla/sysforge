"use client";

import {ArrowRight} from "lucide-react";
import Link from "next/link";
import {useSyncExternalStore} from "react";
import {draftKey,lastLabKey} from "./resume";
import {useHistory} from "./history";
import {labNames} from "./conceptLinks";
import s from "./conceptMap.module.css";

function subscribe(refresh:()=>void){
  window.addEventListener("storage",refresh);
  window.addEventListener("pageshow",refresh);
  return ()=>{window.removeEventListener("storage",refresh);window.removeEventListener("pageshow",refresh)};
}

function readLast(){
  try{
    const id=localStorage.getItem(lastLabKey);
    if(!id || !Object.hasOwn(labNames,id))return "";
    const draft=JSON.parse(localStorage.getItem(draftKey(id))??"null");
    if(!draft?.hasNodes && !draft?.layout?.boxes?.length)return "";
    return id+(draft.challenge?"?mode=sandbox&challenge="+encodeURIComponent(draft.challenge):draft.guided===false?"?mode=sandbox":"");
  }catch{return ""}
}

export function ContinueLab({primary=false,missions}:{primary?:boolean;missions?:Record<string,string[]>}){
  const route=useSyncExternalStore(subscribe,readLast,()=>"");
  const {records,unavailable}=useHistory();
  const lab=route.split("?")[0];
  const ids=missions?.[lab];
  const count=ids?.filter(id=>records[lab]?.includes(id)).length;
  const guided=route===lab;
  const next=ids?.find(id=>!records[lab]?.includes(id));
  const href="/playground/"+(guided && ids?.length?lab+"?mission="+encodeURIComponent(next??ids[0]):route);
  const action=guided && ids?.length && !next?"Review":"Continue";
  const destination=guided?labNames[lab]:labNames[lab]+(route.includes("challenge=")?" Challenge":" Sandbox");
  if(primary) return <>
    <Link href={route ? href : "/playground/url-shortener?mission=wire"}>
      {route ? action+" "+destination : "Start your first lab"} <ArrowRight size={17}/>
    </Link>
    {route && ids && <Link href={"/practice#"+lab}>{count} of {ids.length} missions complete</Link>}
    {!route && <Link href="/practice">Browse labs <ArrowRight size={16}/></Link>}
    <small>{unavailable?"Browser storage unavailable. Progress may not be saved.":"Progress is saved only in this browser. Clearing site data erases it."}</small>
  </>;
  return route?<div className={s.live}><Link href={href}>
    {action} · {destination} <ArrowRight size={15}/>
  </Link></div>:null;
}
