import type {createSimulation} from "./engine";

type Stats=ReturnType<ReturnType<typeof createSimulation>["snapshot"]>;
export const quotaGoals=[
  "Expose the reset. Let all 60 through and spot 20 approvals within one second.",
  "Tune the bucket. Let 24 through in total with no more than 8 in any one second.",
  "Allow 30 of 60 requests with at most 10 in any rolling second.",
  "Keep two apps active. Share one counter and allow 30 of 60 with at most 10 in any rolling second.",
];
export function rateReport(stats:Stats,profile:number){
  const limited=stats.reasons["rate-limited"]??0;
  const errors=stats.failures-limited;
  const client=stats.checks?.clients.find(c=>c.key==="Alice");
  const peak=client?.peak??0;
  const routes=stats.checks?.routes??[];
  const shared=routes.length===1 && routes[0].apps.length>=2;
  const target=[60,24,30,30][profile];
  const ceiling=[20,8,10,10][profile];
  const done=stats.elapsedMs>=6500;
  let feedback="";
  if(errors) feedback="Some requests failed before a quota decision. Check wiring, capacity and online status.";
  else if(stats.pending) feedback="Requests are still pending at the deadline. Check for waiting work.";
  else if(stats.arrivals!==60 || !client || client.allowed+client.denied!==60)
    feedback="Use one 100/s generator for the 60-request test. Reset after manual requests.";
  else if(profile===3 && !shared) feedback="Both apps must actually check the same counter. Separate counters each grant a fresh allowance.";
  else if(profile===0 && peak!==20) feedback="Try a client limit of 10 and a 1,000 ms window. Compare the checks just before and after 1 s.";
  else if(peak>ceiling) feedback="Too many approvals landed within one second. Inspect how much allowance is available during the second pulse.";
  else if(client.allowed!==target) feedback=client.allowed<target
    ?"The policy blocks too much traffic. "+(profile===1?"Try increasing Bucket size by one.":"Review the limit and window length.")
    :"The policy admits more traffic than the target. Review the limit and window length.";
  return {limited,errors,peak,done,passed:done&&!feedback,feedback};
}
