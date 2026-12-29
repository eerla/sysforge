import type {Request,Settings} from "./types";

export type Task={
  source?:string; gate?:{id:string;group:string};
  request:Request; arrival:number; accepted:number; attempts:number; applied:boolean;
  queue:string; manual:boolean;
  onFinish?: (ok:boolean, worker:string, queue:string)=>void;
};
export type ReceiverKey="none"|"attempt"|"message";

// All workers send to the same recipient. Checking and recording a key
// models one atomic operation with the inbox write, scoped to this run.
export class Receiver {
  private seen=new Set<string>();
  private sequence=0;
  policy:ReceiverKey="none";
  accept(id:string){
    const attemptId="A-"+(++this.sequence);
    const key=this.policy==="message"?id:attemptId;
    const accepted=!this.seen.has(key);
    if(this.policy!=="none")this.seen.add(key);
    return {attemptId,accepted};
  }
}

type Entry={key:string;value?:string;attempts:number;reason:string;ms:number;worker?:string};

// A slot stays reserved through processing and retry. Accepted work can always
// return to its owner, even when new publishes have filled the buffer.
export class Broker {
  private ready:Task[]=[];
  private head=0;
  private timers=new Map<number,Task[]>();
  private pending=new Set<Task>();
  private dead:Entry[]=[];
  private log:Entry[]=[];
  private manualLog:Entry[]=[];
  private inbox:Entry[]=[];
  private active=0;
  private retries=0;
  private duplicates=0;
  private duplicateDeliveries=0;
  private receipts=0;
  private example?:{id:string;firstMs:number;worker:string;attemptId:string;retryMs?:number;retryWorker?:string;retryId?:string;blocked?:boolean};
  private attempts=0;
  private delivered=0;
  private permanent=0;
  private permanentDead=0;
  private manualCount=0;
  private recent:number[]=[];
  private recentHead=0;
  private totalMs=0;
  private peak=0;
  private lastDrain:number|null=null;
  private peakWait=0;
  get outstanding(){return this.pending.size}
  retire(now:number){
    for(const task of this.pending){
      this.dead.push(this.note(task,now,"queue removed · dead letter"));
    }
    this.active=0;
    this.head=0;
    this.ready=[];
    this.pending.clear();
    this.timers.clear();
  }
  get depth(){return this.ready.length-this.head}
  private note(task:Task,ms:number,reason:string,worker?:string){
    const entry={key:task.request.key,value:task.request.value,attempts:task.attempts,reason,ms,worker};
    if(task.manual){
      this.manualLog.unshift(entry);
      if(this.manualLog.length>100) this.manualLog.pop();
    }
    if(task.manual || reason!=="delivered" || task.attempts>1){
      this.log.unshift(entry);
      if(this.log.length>24) this.log.pop();
    }
    return entry;
  }
  accept(task:Task){
    if(task.request.fault==="permanent") this.permanent++;
    if(task.manual) this.manualCount++;
    this.pending.add(task);
    this.ready.push(task);
    this.peak=Math.max(this.peak,this.depth);
    if(task.manual) this.note(task,task.accepted,"accepted");
  }
  wake(now:number){
    const due=this.timers.get(now);
    if(!due) return;
    for(const task of due) this.ready.push(task);
    this.timers.delete(now);
    this.peak=Math.max(this.peak,this.depth);
  }
  selectReady(eligible:(task:Task)=>boolean){
    for(let i=this.head;i<this.ready.length;i++){
      if(!eligible(this.ready[i])) continue;
      if(i!==this.head) this.ready.splice(this.head,0,this.ready.splice(i,1)[0]);
      return true;
    }
    return false;
  }
  take(now:number,worker:string): Task | undefined {
    const task=this.ready[this.head];
    if (!task) return undefined;
    this.head++;
    if(this.head>=1024 && this.head*2>=this.ready.length){
      this.ready=this.ready.slice(this.head);
      this.head=0;
    }
    return this.claim(now,worker,task);
  }
  takeManual(now:number,worker:string): Task | undefined {
    for (let i=this.head;i<this.ready.length;i++) {
      if (!this.ready[i].manual) continue;
      const task=this.ready.splice(i,1)[0];
      return this.claim(now,worker,task);
    }
    return undefined;
  }
  private claim(now:number,worker:string,task:Task){
    this.active++;
    this.attempts++;
    task.attempts++;
    this.peakWait=Math.max(this.peakWait,now-task.accepted);
    if(task.manual) this.note(task,now,"processing",worker);
    return task;
  }
  finish(task:Task,worker:string,now:number,config:Settings,interrupted=false,receiver?:Receiver){
    this.active--;
    const fault=task.request.fault;
    let reason=interrupted?"interrupted":fault==="permanent"?"permanent failure":
      fault==="temporary" && task.attempts===1?"temporary failure":"";
    // A lost reply happens after the side effect. Only the recipient's
    // policy decides whether to apply a retry in the configurable experiment.
    const receipt=reason?undefined:receiver?.accept(task.request.key);
    const accepted=!reason && (receipt?.accepted??!task.applied);
    if(accepted){
      this.receipts++;
      if(task.applied)this.duplicateDeliveries++;
    }else if(!reason)this.duplicates++;
    if(task.manual && accepted){
      this.inbox.unshift({key:task.request.key,value:task.request.value,attempts:task.attempts,reason:"received",ms:now,worker});
      if(this.inbox.length>20) this.inbox.pop();
    }
    if(!reason && task.applied && this.example?.id===task.request.key){
      this.example={...this.example,retryMs:now,retryWorker:worker,retryId:receipt?.attemptId,blocked:!accepted};
    }
    if(!reason && !task.applied && fault==="lost-ack"){
      this.example??={id:task.request.key,firstMs:now,worker,attemptId:receipt?.attemptId??String(task.attempts)};
      task.applied=true;
      reason="acknowledgement lost";
    }
    if(reason && task.attempts<config.maxAttempts!){
      const due=now+config.retryMs!;
      const batch=this.timers.get(due)??[];
      batch.push(task);
      this.timers.set(due,batch);
      this.retries++;
      this.note(task,now,reason+" · retry scheduled",worker);
      return;
    }
    if (task.onFinish && (!reason || task.attempts >= config.maxAttempts!)) {
      this.pending.delete(task);
      task.onFinish(!reason, worker, task.queue);
    }
    this.pending.delete(task);
    if(!this.pending.size) this.lastDrain=now;
    if(reason){
      if(task.request.fault==="permanent") this.permanentDead++;
      this.dead.push(this.note(task,now,reason+" · dead letter",worker));
      return;
    }
    this.delivered++;
    this.recent.push(now);
    if(this.recent.length>4096) this.trimRecent(now);
    this.totalMs+=now-task.arrival;
    this.note(task,now,!accepted?"duplicate suppressed":task.applied?"delivered twice":"delivered",worker);
    return true;
  }
  private trimRecent(now:number){
    while(this.recentHead<this.recent.length && this.recent[this.recentHead]<=now-1000) this.recentHead++;
    if(this.recentHead>2048){
      this.recent=this.recent.slice(this.recentHead);
      this.recentHead=0;
    }
  }
  snapshot(now:number){
    this.trimRecent(now);
    const first=this.pending.values().next().value;
    const front=this.ready[this.head];
    return {queued:this.depth,active:this.active,waiting:this.pending.size-this.active-this.depth,
      lastSecond:this.recent.length-this.recentHead,permanent:this.permanent,permanentDead:this.permanentDead,manualCount:this.manualCount,
      oldestMs:first?now-first.accepted:0,peakWait:this.peakWait,peak:this.peak,
      delivered:this.delivered,dead:this.dead.length,attempts:this.attempts,retries:this.retries,
      receipts:this.receipts,duplicateDeliveries:this.duplicateDeliveries,example:this.example,
      duplicates:this.duplicates,totalMs:this.totalMs,lastDrain:this.lastDrain,
      front:front?.request.key,log:this.log.slice(),manualLog:this.manualLog.slice(),inbox:this.inbox.slice(),letters:this.dead.slice(-20).reverse()};
  }
}
