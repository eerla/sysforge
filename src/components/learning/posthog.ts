import type {FunnelEvent} from "./funnel";

export function ingestion(token?:string,region="us"){
  if(!token?.startsWith("phc_") || (region!=="us" && region!=="eu"))return;
  return {token,url:"https://"+region+".i.posthog.com/batch/"};
}

// Explicit events only. Never capture page URLs, DOM contents or account identities.
export function captureBatch(events:FunnelEvent[],id:string,token:string,start:number){
  return {
    api_key:token,
    batch:events.map(({name,data},index)=>({
      event:name,
      distinct_id:id,
      timestamp:new Date(start+index).toISOString(),
      properties:{...data,$process_person_profile:false,$geoip_disable:true}
    }))
  };
}
