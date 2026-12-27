"use client";

import Link from "next/link";
import {useSyncExternalStore} from "react";
import {draftKey,lastLabKey} from "./resume";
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
    return id+(draft.challenge?"?mode=sandbox&challenge="+encodeURIComponent(draft.challenge):"");
  }catch{return ""}
}

export function ContinueLab(){
  const route=useSyncExternalStore(subscribe,readLast,()=>"");
  return route?<div className={s.live}><Link href={"/playground/"+route}>
    Continue learning · {labNames[route.split("?")[0]]} →
  </Link></div>:null;
}
