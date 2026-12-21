import type {Course,Mission,Context,Attempt,Progress} from "./course";
import {recordTrial} from "./diagnosis.ts";

export function scenarios(id:string,panelLabel:string,missions:Mission[],
  passed:(index:number,c:Context,facts:Progress["facts"],event?:Attempt)=>boolean):Course{
  return {
    id,missions,panelLabel,
    coach(c,node,progress){
      const m=c.stats.metrics[node.id];
      const stage=c.stage??0;
      const trial=missions[stage].trial;
      const d=progress.diagnosis;
      const out=c.edges.filter(([a])=>a===node.id).map(([,b])=>b);
      const result=(metric:string,tip:string)=>({metric,tip:
        d?.recovered && trial?.target===node.type?"Recovery verified. "+tip:tip});
      if(!m.online) return result("Offline",m.forcedDown?"This outage is scheduled. Watch what happens to unfinished work.":"Bring this component online and retry.");
      if(m.broker) return result(m.broker.queued+" ready · "+m.broker.waiting+" retrying",
        m.broker.dead?m.broker.dead+" exhausted their attempts. Inspect dead letters in "+panelLabel+".":
        "Compare ready work with active leases ("+m.broker.active+"). Acknowledgements remove completed jobs.");
      if(m.quota) return result(m.quota.allowed+" allowed · "+m.quota.denied+" limited",[
        "Compare decisions just before and after the clock resets.",
        "Watch tokens refill between bursts. Burst size limits how many can accumulate.",
        "Check when the oldest allowed request leaves the rolling window.",
        "Follow the incoming wires. Which servers spend this allowance?"
      ][stage]);
      if(m.storage) return result((m.storage.bytes<1048576?m.storage.bytes+" B":Number((m.storage.bytes/1048576).toFixed(2))+" MiB")+" / "+m.storage.capacityMiB+" MiB",
        node.type==="object"?"Check for a body with the same key as the index reference.":
        stage===0?"Compare free space with the size of the next paste.":"Inspect the index value. Where does it point?");
      if(node.type==="cache") return result(m.hits+" hits · "+m.misses+" misses","Compare the cached expiry with the original deadline after a late read.");
      if(node.type==="worker") return result(m.capacity+"/s · "+m.finished+" processed",
        id==="web-crawler"?"Compare fetch attempts with unique pages in Crawl monitor. A retry can revisit the same URL.":
        "Effective capacity includes any slowdown. Compare the combined rate of connected workers with incoming messages.");
      if(node.type==="scheduler") return result(m.finished+" scheduled","Compare the per-host gap with consecutive start times in Crawl monitor.");
      if(node.type==="database") return result(m.finished+" operations",id==="web-crawler"?
        "Inspect the claimed URLs. Are repeated discoveries reaching this store?":"An inbox record confirms acceptance. Check separately for delivery.");
      if(node.type==="traffic") return result(m.finished+" processed","Open "+panelLabel+" to inspect the workload and its results.");
      return result(m.backlog+" waiting · "+m.finished+" processed",!out.length?"Use Connect to to add a downstream path.":
        "Routes to "+out.join(", ")+". "+(node.type==="balancer"?"Compare work across the connected servers.":
          id==="rate-limiter"?"Compare the counter used by each server.":id==="pastebin"?"Check which stores the app can reach.":
          id==="web-crawler"?"Trace a discovered URL before it joins the queue.":"Acceptance and delivery happen at different stages."));
    },
    failure(reason){
      const messages:Record<string,string>={
        "missing-entry":"Connect the traffic generator to a receiving service.",
        "no-healthy-target":"Connect an online server to the load balancer.",
        overflow:"The waiting line is full. Check traffic and capacity.",
        offline:"A required component is offline.",
        "buffer-full":"The queue has no free slots. Check its workers.",
        "storage-full":"The stored data would exceed the available space.",
        "unknown-paste":"The ID expired or has no record.",
        "missing-object":"The app could not reach a store for the body.",
        "missing-queue":"Connect a message queue to this app.",
        "missing-limiter":"Connect a rate limiter to this app.",
        "missing-database":"The app needs a database connection."
      };
      const [node,code]=reason.split("/");
      return (code?node+" · ":"")+(messages[code??node]??(code??node).replaceAll("-"," "));
    },
    observe(previous,c,event){
      const i=c.stage??0;
      const facts={...previous.facts};
      const id=missions[i].id;
      const trial=missions[i].trial;
      if(c.guided && trial){
        const ok=passed(i,c,facts,event);
        return recordTrial({...previous,facts},id,trial,c,ok,event);
      }
      if(!previous.done.includes(id) && passed(i,c,facts,event))
        return {facts,done:[...previous.done,id]};
      return {...previous,facts};
    },
    advise({nodes,stats,edges}){
      const source=nodes.find(n=>n.type==="traffic");
      if(!source) return "Choose Starter or add a traffic generator to begin.";
      if(!edges.some(([id])=>id===source.id)) return "The generator needs an outgoing connection. Select it and use Connect to.";
      const stalled=nodes.find(n=>stats.metrics[n.id]?.broker?.queued && !edges.some(([a,b])=>a===n.id&&stats.metrics[b]?.online));
      if(stalled) return stalled.id+" is holding work without an available worker.";
      const down=nodes.find(n=>stats.metrics[n.id]?.online===false);
      if(down) return down.id+" is offline. Check the request path for an alternative.";
      return "";
    }
  };
}
