import type {createSimulation} from "./engine";

type Snapshot=ReturnType<ReturnType<typeof createSimulation>["snapshot"]>;
export function deliveryReport(stats:Snapshot,profile:number){
  const queues=[...Object.values(stats.metrics).flatMap(m=>m.broker?[m.broker]:[]),...stats.retired];
  const sum=(field:"queued"|"active"|"waiting"|"delivered"|"dead"|"permanent"|"permanentDead"|
    "receipts"|"duplicateDeliveries"|"attempts"|"duplicates"|"retries"|"totalMs"|"lastSecond"|"manualCount")=>
    queues.reduce((n,q)=>n+q[field],0);
  const delivered=sum("delivered"),dead=sum("dead"),ready=sum("queued"),active=sum("active"),waiting=sum("waiting");
  const remaining=ready+active+waiting;
  const peak=Math.max(0,...stats.historyPoints.map(v=>v.ready));
  const oldest=Math.max(0,...queues.map(q=>q.oldestMs));
  const clearAt=stats.historyPoints.find(p=>p.ms>3000 && p.ready===0)?.ms;
  const goal=profile===1?21000:12000;
  const done=stats.elapsedMs>=14000;
  const retrying=sum("retries");
  const duplicateCount=sum("duplicates");
  const issues:string[]=[];
  if(sum("manualCount")) issues.push("Reset for a clean timed run after manual testing.");
  if(stats.arrivals<goal) issues.push("Check the generator. The target needs at least 1,000/s before burst scaling.");
  if(stats.failures) issues.push("Publishes failed. Check the failure causes below the canvas and the queue’s buffer slots.");
  if(stats.pending) issues.push("Publish requests are still waiting for acceptance.");
  if(remaining) issues.push("Work remains. Check for a connected, online worker with enough capacity.");
  if(dead!==sum("permanentDead")) issues.push("Recoverable work went to dead letters. Check attempts and retry delay.");
  if(sum("duplicateDeliveries")) issues.push("A retry reached the inbox twice. Check how the recipient identifies repeats.");
  if(profile===4 && !sum("duplicateDeliveries") && !duplicateCount)
    issues.push("Keep retries enabled. Set Max attempts on the queue to at least 2.");
  if(profile===3 && (!stats.outageTarget || !retrying || !sum("permanentDead") || (!duplicateCount && !sum("duplicateDeliveries"))))
    issues.push("Exercise the outage, retries, duplicate suppression and permanent failures together.");
  const arrivalsAt=(ms:number)=>stats.historyPoints.find(p=>p.ms===ms)?.arrivals??0;
  if(profile===1 && arrivalsAt(3000)-arrivalsAt(2000)<10000)
    issues.push("Check the burst. The test expects 10,000/s at 2–3 s.");
  if(delivered+dead!==stats.successes && !remaining) issues.push("Some accepted messages have no recorded outcome.");
  const mean=delivered?sum("totalMs")/delivered:null;
  return {ready,active,waiting,remaining,peak,oldest,delivered,dead,goal,done,issues,mean,
    manualCount:sum("manualCount"),receipts:sum("receipts"),duplicateDeliveries:sum("duplicateDeliveries"),
    example:queues.find(q=>q.example?.retryMs)?.example??queues.find(q=>q.example)?.example,
    retrying,duplicateCount,attempts:sum("attempts"),lastSecond:sum("lastSecond"),
    drainMs:profile===1 && peak>0 && clearAt!==undefined?clearAt-3000:null};
}
