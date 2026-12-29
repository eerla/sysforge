import {captureBatch,ingestion} from "./posthog";
import {advanceFunnel,type Action,type Source} from "./funnel";

const config=ingestion(process.env.NEXT_PUBLIC_POSTHOG_TOKEN,process.env.NEXT_PUBLIC_POSTHOG_REGION);
const key="sysforge.funnel.v2";
let pending:{path:string;source:Source;time:number}|undefined;

export function rememberLink(link:HTMLAnchorElement){
  if(link.origin!==location.origin || !link.pathname.startsWith("/playground/"))return;
  const source=location.pathname==="/practice"?"practice":
    location.pathname==="/"?new URL(link.href).searchParams.get("from")==="demo"?"demo":"hero":"other";
  pending={path:link.pathname,source,time:Date.now()};
}

export function labSource():Source{
  return pending?.path===location.pathname && Date.now()-pending.time<60000?pending.source:"direct";
}

export function measureAction(action:Action){
  if(!config)return;
  try{
    const saved=localStorage.getItem(key);
    const previous=saved?JSON.parse(saved):null;
    const now=Date.now();
    const {state,events}=advanceFunnel(previous,action,now,
      !saved && !!localStorage.getItem("sysforge.missions.v1"));
    const fresh=events[0]?.name==="session_started";
    const id=fresh?crypto.randomUUID():previous.id;
    // Preserve funnel order even when a lab and its mission mount in the same millisecond.
    const start=fresh?now:Math.max(now,previous.nextTime);
    localStorage.setItem(key,JSON.stringify({...state,id,nextTime:start+events.length}));
    if(!events.length)return;
    void fetch(config.url,{
      method:"POST",credentials:"omit",referrerPolicy:"no-referrer",keepalive:true,
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify(captureBatch(events,id,config.token,start))
    }).catch(()=>{ /* Offline or blocked analytics must never interrupt learning. */ });
  }catch{ /* Skip measurement when browser storage is unavailable. */ }
}
