import type { Trace } from "@/simulation/engine";

const problems: Record<string,[string,string]> = {
  "missing-key":["404 Not Found","There’s no stored link to update. Create this code first or check the spelling."],
  "unknown-link":["404 Not Found","The database has no destination for this code. Check the spelling or create the link again."],
  "duplicate-key":["409 Conflict","This code is already in use. Choose another code or update its destination."],
  "missing-entry":["No HTTP response","The client has no route to a server. Connect it to an app or load balancer."],
  "missing-database":["503 Service Unavailable","The app has no database connection. Wire it to a database and retry."],
  "missing-cache":["503 Service Unavailable","No cache is connected for this operation. Connect one to an app that shares this database."],
  "no-healthy-target":["503 Service Unavailable","The load balancer has no available app server. Connect a server or bring one online."],
  offline:["503 Service Unavailable","A required component is offline. Bring it online or route around it."],
  overflow:["503 Service Unavailable","The waiting line is full. Reduce traffic or increase the overloaded component’s capacity."],
  timeout:["504 Gateway Timeout","An upstream service did not finish within 10 simulated seconds. Check its queue, capacity and delay."],
};

export function problemMessage(reason:string){
  const parts=reason.split("/");
  const description=problems[parts.at(-1)!]?.[1];
  if(!description) return reason;
  return (parts.length>1?parts[0]+" · ":"")+description;
}

// HTTP is a presentation convention of this challenge. The engine only
// records the failed operation and where its signal traveled.
export function explainFailure(trace:Trace,reason:string) {
  const key=reason.split("/").at(-1)!;
  const origin=trace.steps.find(h=>h.failure===reason);
  const routed=trace.steps.filter(h=>h.action==="route");
  const [status,message]=problems[key]??["500 Internal Server Error","The service couldn’t complete this request. Check the highlighted component."];
  const direct=routed.length<2 && (origin?.kind==="app" || origin?.kind==="balancer");
  if((key==="timeout" || key==="offline") && (origin?.kind==="traffic" || direct))
    return {status:"No HTTP response",message:key==="timeout"
      ?"The client stopped waiting after 10 simulated seconds. Check the server delay and capacity."
      :"The client couldn’t reach a running service. Bring the offline component back online."};
  return {status,message};
}
