import {scenarios} from "../../../components/learning/scenarios.ts";
type Check=Parameters<typeof scenarios>[3];
import {rateReport} from "../../../simulation/rateReport.ts";
const check:Check=(i,{stats})=>rateReport(stats,i).passed;

import type {RunDecision} from "../../../components/learning/completion";
function budget(profile:number):RunDecision{
  const field=profile===1?"burst":"limit";
  return {
    label:profile===1?"Tokens refill at 10/s in the starter. How many should fit at once?":
      profile===0?"Ten clicks arrive just before the reset and ten just after. Pick the smallest limit that lets both bursts through.":
        "The same bursts now share a rolling second. How many approvals should fit?",
    describe:value=>profile===1?value+" tokens":value+" per window",
    options:profile===1?["4","5","6","8"]:["5","10","15"],
    setting:{kind:"limiter",field},
    matches(stats,choice){
      const checks=stats.checks?.recent;
      return checks?.length===60 && checks.every(e=>e[field]===Number(choice) && e.window===1000 && e.limit===10 &&
        e.policy===["fixed","token","sliding"][profile]);
    },
    finished:stats=>rateReport(stats,profile).done,
    feedback(stats){
      const r=rateReport(stats,profile);
      if(!r.errors && !stats.pending && stats.arrivals===60){
        if(profile===0 && r.peak<20)return "Compare the allowances just before and after the clock resets.";
        if(profile===1)return stats.successes<24?"The bucket ran dry too soon. How much could it hold at the start?":"Check both the initial burst and refill rate.";
        if(profile===2)return r.peak>10?"Too many requests fit in one second. Try a smaller budget.":"How many more requests could fit without exceeding ten per second?";
      }
      return r.feedback||"Check the 1,000 ms window and client limit of 10.";
    }
  };
}

export const learning=scenarios("rate-limiter","Decisions",[
  {id:"Fixed",check:{
    decision:budget(0),
    prompt:"Can a 10-per-second clock window allow more than 10 requests in one rolling second?",
    predictions:["Yes","No"],
    question:"Why did the rolling peak exceed 10?",
    answers:["The clock reset between bursts","The client used two servers"],correct:0,
    hint:"Inspect requests 10 and 11 on either side of the reset.",
    evidence:stats=>{
      const r=rateReport(stats,0);
      return stats.successes+" allowed · "+r.limited+" limited · peak "+r.peak+" in one second";
    }
  },title:"Clock boundaries",concept:"lessonFixed",
    goal:"Can a clock reset let twice the allowance through in one second?",
    hints:["What changes at one second?","Select checks 10 and 11 and compare allowances.","Choose 10 and Run. Compare the last request before the reset with the first after it."],
    lesson:"A clock reset permitted twice the expected burst."},
  {id:"Bucket",check:{
    decision:budget(1),
    prompt:"With refill unchanged, what does a larger full bucket allow?",
    predictions:["A bigger initial burst","Faster refill","Neither"],
    question:"Which setting controls how quickly spent tokens return?",
    answers:["Bucket size","Refill rate"],correct:1,
    hint:"Stored tokens can be spent immediately. Replacing them takes time.",
    evidence:stats=>{
      const r=rateReport(stats,1);
      return stats.successes+" allowed · "+r.limited+" limited · peak "+r.peak+" in one second";
    }
  },title:"Token refill",concept:"lessonBucket",
    goal:"Allow 24 requests with at most eight approvals in any one second.",
    hints:["How many tokens are available at the start of a burst?","Keep the refill rate constant and adjust the bucket.","Set quota’s Bucket size to 6. Apply and run again."],
    lesson:"The burst allowance changed without raising the refill rate."},
  {id:"Rolling",check:{
    decision:budget(2),
    prompt:"Will crossing a clock boundary restore the entire allowance?",
    predictions:["Yes","No"],
    question:"Why were some requests limited after the boundary?",
    answers:["The server was offline","Recent approvals still counted","All clients were blocked"],correct:1,
    hint:"A rolling window looks back from each new request.",
    evidence:stats=>{
      const r=rateReport(stats,2);
      return stats.successes+" allowed · "+r.limited+" limited · peak "+r.peak+" in one second";
    }
  },title:"Sliding windows",concept:"lessonRolling",
    goal:"Allow 30 requests and keep every rolling second at or below ten.",
    hints:["Does the clock boundary restore the whole allowance?","Select a limited request and read the retry time.","Run with a 1,000 ms window and limit 10. Inspect the rolling window."],
    lesson:"The limiter enforced the rolling cap. HTTP 429 is an intentional refusal."},
  {id:"Counter",title:"Atomic counters",concept:"lessonCounter",
    trial:{
      requireFault:"This layout already meets the goal. Try separate counters first. Use More tools and Starter for the original problem, or edit your wiring and run again.",
      target:"limiter",locate:"Which component records how much of the budget Alice has spent?",
      prompt:"Alice uses two servers. How many requests will get through in her busiest second?",
      prediction:["Fewer than 10","10","More than 10"],
      investigate:"Run both servers. Compare Alice’s busiest second with her 10/s limit. Inspect a decision from each server.",
      question:"Which detail tells you whether the servers spend the same allowance?",
      choices:["The counter used for each decision","The number of requests sent","Matching server speeds"],correct:0,
      retry:"Two servers can run equally fast while keeping different records for Alice.",
      repair:"Keep both apps active. Run again and allow 30 of 60, with at most 10 in any second and no service errors.",
      reflection:"A 429 is an intentional refusal. What would happen if the shared counter went offline?",
      recoveryHints:["Look at outgoing wires on east and west.","A client should spend one budget regardless of which server answers.","Select west. Change Request counter from counterB to counterA, then run again."],
      evidence({stats}){
        const r=rateReport(stats,3);
        if(r.done) return stats.successes+" allowed · "+r.limited+" limited · peak "+r.peak+"/s · "+r.errors+" errors";
      }
    },
    goal:"Keep two servers active while enforcing one allowance per client.",
    hints:["Compare counter names in the decisions.","Both apps need to consult one source of truth.","Select west, choose counterA under Request counter and rerun."],
    lesson:"Both servers used the same allowance."}
],check);
