import {scenarios} from "../../../components/learning/scenarios.ts";
type Check=Parameters<typeof scenarios>[3];
import {deliveryReport} from "../../../simulation/deliveryReport.ts";
const check:Check=(i,{stats},_,event)=>{
  if(!i) return event?.request.type==="publish" && !!event.trace.result?.ok;
  const r=deliveryReport(stats,i-1);
  if(i===1 && Object.values(stats.metrics).some(m=>m.broker?.inbox.length)) return true;
  return r.done&&!r.issues.length;
};

export const learning=scenarios("notifications","Messages",[
  {id:"Intake",startInPanel:true,title:"Acceptance",concept:"lessonIntake",
    goal:"Publish a message and find its record in the inbox.",
    hints:["Who accepted the message?","Look for a record in the database inspector.","Choose Starter, Publish and select inbox. Follow the replay to the write."],
    lesson:"Your message is stored. Delivery still needs a worker."},
  {id:"Delivery",startInPanel:true,title:"Queue lifecycle",concept:"lessonDelivery",
    goal:"Deliver one manual message to the simulated recipient, or finish the 1,000/s run.",
    hints:["Compare acceptance with receipt.","Time only moves during Run or Advance. Watch the worker take a message.","Under Try one message, Publish and advance 25 ms twice. Reset before a timed run."],
    lesson:"The worker delivered the message after acceptance."},
  {id:"Burst",title:"Buffering",concept:"lessonBurst",
    goal:"Absorb a one-second surge of 10,000/s and deliver all 21,000 messages.",
    hints:["When does the queue peak?","Buffer slots hold waiting and active jobs.","Run with Starter. If the queue overflows, restore 10,000 buffer slots and run again."],
    lesson:"The queue held the burst while workers caught up."},
  {id:"Consumers",title:"Consumer capacity",concept:"lessonConsumers",
    trial:{
      target:"worker",locate:"Which component takes messages off the queue and delivers them?",
      prompt:"At quarter speed, how many of the 12,000 messages will reach recipients by 14 seconds?",
      prediction:["All","Some","None"],
      investigate:"Run the campaign. Compare accepted messages with deliveries after the final two seconds.",
      question:"Once messages are accepted, what determines how fast the waiting line drains?",
      choices:["Queue storage space","Combined worker throughput","Number of API servers"],correct:1,
      retry:"Look at messages already waiting. Which component actually sends them?",
      repair:"Keep the slowdown. Change your design and Run again. Finish every delivery by 14 seconds.",
      reflection:"A larger buffer buys time during a burst. What would another worker cost during quiet hours?",
      recoveryHints:["Inspect the worker’s normal capacity and multiply by 0.25.","Compare that rate with 1,000 arrivals/s. Can more than one sender draw from the queue?","Connect outbox to another worker or raise sender capacity to 4,000/s. Run again."],
      evidence({stats}){
        const r=deliveryReport(stats,2);
        if(r.done) return stats.successes.toLocaleString("en-US")+" accepted · "+r.delivered.toLocaleString("en-US")+" delivered · "+r.remaining.toLocaleString("en-US")+" unfinished · "+stats.failures+" rejected";
      }
    },
    goal:"Deliver 12,000 messages in 14 seconds while workers run at 25% speed.",
    hints:["Compare arrivals with effective worker rate.","Look at the number of jobs left after traffic stops.","Connect a second worker to outbox or raise sender capacity to 4,000/s and run again."],
    lesson:"Enough consumer capacity kept delivery on pace."},
  {id:"Recovery",title:"Retries and idempotency",concept:"lessonRecovery",
    goal:"Recover from the worker outage and isolate permanent failures without duplicate deliveries.",
    hints:["Which failures can recover?","Compare retries, duplicates prevented and dead letters.","Use Starter with three attempts. Run through the outage and inspect message history."],
    lesson:"Retries recovered temporary failures. Permanent ones went to dead letters."}
],check);
