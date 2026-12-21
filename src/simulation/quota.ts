import type {Settings} from "./types";

export type Policy="fixed"|"token"|"sliding";
export type QuotaDecision={
  limit:number;window:number;burst:number;balance:number;
  key:string;ms:number;allowed:boolean;remaining:number;retryMs:number;policy:Policy;
};
type State={start:number;used:number;last:number;credit:number;timestamps:number[];head:number};

// One synchronous check and debit per client. Every app wired to this
// instance sees the previous operation, even within the same clock tick.
export class Quota {
  private clients=new Map<string,State>();
  private signature="";
  allowed=0;
  denied=0;
  last?:QuotaDecision;
  check(key:string,ms:number,policy:Policy,config:Settings):QuotaDecision{
    const limit=config.limit!,window=config.windowMs!,burst=config.burst!;
    const signature=[policy,limit,window,burst].join("/");
    if(signature!==this.signature){
      this.clients.clear();
      this.signature=signature;
    }
    const s=this.clients.get(key)??{start:0,used:0,last:ms,credit:burst*window,timestamps:[],head:0};
    this.clients.set(key,s);
    let allowed:boolean,remaining:number,retryMs=0;
    if(policy==="fixed"){
      const start=Math.floor(ms/window)*window;
      if(start!==s.start){s.start=start;s.used=0}
      allowed=s.used<limit;
      if(allowed) s.used++;
      else retryMs=start+window-ms;
      remaining=limit-s.used;
    }else if(policy==="token"){
      // One token costs window units. Integer credit avoids refill rounding.
      s.credit=Math.min(burst*window,s.credit+(ms-s.last)*limit);
      s.last=ms;
      allowed=s.credit>=window;
      if(allowed) s.credit-=window;
      else retryMs=Math.ceil((window-s.credit)/limit);
      remaining=Math.floor(s.credit/window);
    }else{
      while(s.head<s.timestamps.length && s.timestamps[s.head]<=ms-window) s.head++;
      if(s.head>256 && s.head*2>=s.timestamps.length){
        s.timestamps=s.timestamps.slice(s.head);
        s.head=0;
      }
      allowed=s.timestamps.length-s.head<limit;
      if(allowed) s.timestamps.push(ms);
      else retryMs=s.timestamps[s.head]+window-ms;
      remaining=limit-(s.timestamps.length-s.head);
    }
    if(allowed) this.allowed++; else this.denied++;
    return this.last={key,ms,policy,allowed,remaining,retryMs,limit,window,burst,balance:policy==="token"?s.credit/window:remaining};
  }
}

export type CheckEvent=QuotaDecision & {app:string;node:string};
export class QuotaLog {
  private recent:CheckEvent[]=[];
  private clients=new Map<string,{times:number[];head:number;peak:number;allowed:number;denied:number}>();
  private routes=new Map<string,Set<string>>();
  record(event:CheckEvent){
    const {app,node,key,ms,allowed}=event;
    const apps=this.routes.get(node)??new Set<string>();
    apps.add(app);
    this.routes.set(node,apps);
    const c=this.clients.get(key)??{times:[],head:0,peak:0,allowed:0,denied:0};
    this.clients.set(key,c);
    if(allowed){
      c.allowed++;
      while(c.head<c.times.length && c.times[c.head]<=ms-1000) c.head++;
      if(c.head>1024 && c.head*2>c.times.length){c.times=c.times.slice(c.head);c.head=0}
      c.times.push(ms);
      c.peak=Math.max(c.peak,c.times.length-c.head);
    }else c.denied++;
    this.recent.push(event);
    if(this.recent.length>256) this.recent.splice(0,128);
  }
  snapshot(){
    return {recent:this.recent.slice(-60),
      clients:Array.from(this.clients,([key,{allowed,denied,peak}])=>({key,allowed,denied,peak})),
      routes:Array.from(this.routes,([node,apps])=>({node,apps:[...apps]}))};
  }
}
