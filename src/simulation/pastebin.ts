import type {Challenge} from "./types";

export function pastebin(stage:1|2|3):Challenge {
  const split=stage>=2, timed=stage===3;
  const challenge:Challenge={
    id:"pastebin-"+stage,name:"Design a Pastebin",difficulty:"Beginner",
    description:"Run reads your pastes. With no pastes, traffic creates examples first. Expired IDs keep receiving requests so you can observe misses.",
    storage:{
      database:{capacityMiB:16,transferMiBps:25,costPerGiB:10},
      object:{capacityMiB:512,transferMiBps:100,costPerGiB:1},
      cache:{capacityMiB:256,transferMiBps:500,costPerGiB:25},
    },
    available:["traffic","balancer","app","database"],
    nodes:[{id:"clients",type:"traffic",config:{capacity:100}},{id:"api",type:"app"},{id:"index",type:"database"}],
    edges:[["clients","api"],["api","index"]],
    requestTypes:["create","open"],
    goals:{durationMs:10000,successFraction:0.99,p95Ms:150},
    generate(i,source,keys){
      if(keys.length) return {type:"open",key:keys[i%keys.length]};
      return {type:"create",key:source+"-"+i,value:"Example paste "+i,ttlMs:timed?10000:undefined};
    },
    *workflow({type,key,value,ttlMs,bytes},connected,_peers,now){
      if(type==="create"){
        if(!value?.trim()) return {ok:false,reason:"empty-paste"};
        bytes=Math.max(bytes??0,new TextEncoder().encode(value).length);
        const expires=timed ? now()+(ttlMs??10000) : undefined;
        if(split){
          if(!connected("database")) return {ok:false,reason:"missing-database"};
          yield {target:"object",action:"insert",key,value,expires,bytes};
          value=JSON.stringify({object:key,bytes,expiresAtMs:expires});
          bytes=new TextEncoder().encode(value).length;
        }
        yield {target:"database",action:"insert",key,value,expires,bytes};
        if(expires!==undefined && now()>=expires) return {ok:false,reason:"expired"};
        return {ok:true,value:key};
      }
      const cache=timed && connected("cache");
      if(cache){
        const hit=yield {target:"cache",action:"get",key};
        if(hit!==undefined) return {ok:true,value:hit};
      }
      const row=yield {target:"database",action:"get",key};
      if(row===undefined) return {ok:false,reason:"unknown-paste"};
      if(!split) return {ok:true,value:row};
      const meta:{object:string;bytes:number;expiresAtMs?:number}=JSON.parse(row);
      const body=yield {target:"object",action:"get",key:meta.object};
      const expired=()=>meta.expiresAtMs!==undefined && now()>=meta.expiresAtMs;
      if(expired()) return {ok:false,reason:"expired"};
      if(body===undefined) return {ok:false,reason:"missing-body"};
      if(cache) yield {target:"cache",action:"put",key,value:body,bytes:meta.bytes,expires:meta.expiresAtMs};
      return expired()?{ok:false,reason:"expired"}:{ok:true,value:body};
    },
  };
  if(split){
    challenge.available.push("object");
    challenge.nodes.push({id:"files",type:"object"});
    challenge.edges.push(["api","files"]);
  }
  if(timed){
    challenge.available.push("cache");
    challenge.nodes.push({id:"hot",type:"cache"});
    challenge.edges.push(["api","hot"]);
  }
  return challenge;
}
