import {scenarios} from "../../../components/learning/scenarios.ts";
type Check=Parameters<typeof scenarios>[3];
import {deliveryReport} from "../../../simulation/deliveryReport.ts";
const check:Check=(i,{stats},facts,event)=>{
  if(!i){
    if(event?.request.type!=="publish" || !event.trace.result?.ok)return false;
    const store=event.trace.steps.find(h=>h.kind==="database" && h.action==="put");
    if(!store)return false;
    facts.inspectNode=store.node;
    return true;
  }
  const r=deliveryReport(stats,i===4?4:i-1);
  if(i===1 && Object.values(stats.metrics).some(m=>m.broker?.inbox.length)) return true;
  return r.done&&!r.issues.length;
};

export const learning=scenarios("notifications","Messages",[
  {id:"Intake",startInPanel:true,title:"Acceptance",concept:"lessonIntake",
    inspectResult:{question:"Accepted. Which component wrote the message?",hint:"Follow the write in the replay. Who keeps the record after the server replies?"},
    goal:"Publish a message. What does acceptance actually guarantee?",
    hints:["Who accepted the message?","Look for a record in the database inspector.","Choose Starter, Publish and select inbox. Follow the replay to the write."],
    lesson:"Your message is stored. Delivery still needs a worker."},
  {id:"Delivery",check:{
    manual:true,
    prompt:"When the queue accepts a message, has the recipient received it?",
    predictions:["Yes","Not necessarily"],
    evidence:stats=>{
      const r=deliveryReport(stats,0);
      const received=Object.values(stats.metrics).reduce((n,m)=>n+(m.broker?.inbox.length??0),0);
      return received?received+" received in the simulated inbox":stats.successes+" accepted · "+r.delivered+" delivered";
    },
    question:"What confirms delivery beyond acceptance?",
    answers:["The API accepted the request","The worker delivered it to the recipient"],correct:1,
    hint:"A queue can hold accepted work while the worker is offline."
  },startInPanel:true,title:"Queue lifecycle",concept:"lessonDelivery",
    goal:"Deliver one manual message to the simulated recipient, or finish the 1,000/s run.",
    hints:["Compare acceptance with receipt.","Time only moves during Run or Advance. Watch the worker take a message.","Under Try one message, Publish and advance 25 ms twice. Reset before a timed run."],
    lesson:"The worker delivered the message after acceptance."},
  {id:"Burst",check:{
    decision:{
      describe:value=>value+" slots",
      label:"Workers keep delivering during the spike. How many queue slots will you reserve?",
      options:["1000","5000","10000"],
      setting:{kind:"queue",field:"entries"},
      finished:stats=>deliveryReport(stats,1).done,
      matches:stats=>!deliveryReport(stats,1).issues.length,
      feedback(stats){
        const r=deliveryReport(stats,1);
        return stats.failures?stats.failures+" rejected. Compare the peak waiting line with the slots available.":r.issues[0]??"Check the queue size.";
      }
    },
    prompt:"During the spike, where will work wait if workers fall behind?",
    predictions:["In the queue","At the recipient","Nowhere"],
    evidence:stats=>{
      const r=deliveryReport(stats,1);
      return stats.failures+" rejected, "+r.peak+" peak ready · "+r.remaining+" unfinished · "+r.delivered+" delivered";
    },
    question:"What does a larger buffer change during a burst?",
    answers:["How much work can wait","How quickly each worker delivers"],correct:0,
    hint:"Compare the peak queue with the work left after the burst."
  },title:"Buffering",concept:"lessonBurst",
    goal:"Absorb a one-second surge of 10,000/s and deliver all 21,000 messages.",
    hints:["When does the queue peak?","Buffer slots hold waiting and active jobs.","Run with Starter. If the queue overflows, restore 10,000 buffer slots and run again."],
    lesson:"The queue held the burst while workers caught up."},
  {id:"Consumers",title:"Consumer capacity",concept:"lessonConsumers",
    trial:{
      requireFault:"Your workers already keep up. Use Starter or reduce worker capacity to observe a backlog before repairing it.",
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
  {id:"Recovery",check:{
    baseline:stats=>{
      if(stats.elapsedMs<14000 || stats.receiverKey!=="none")return 0;
      const r=deliveryReport(stats,4);
      return !stats.outageTarget && !r.manualCount && stats.arrivals>=r.goal ? r.duplicateDeliveries : 0;
    },
    verified:stats=>stats.receiverKey==="message",
    prompt:"If delivery succeeds but confirmation is lost, could a retry deliver twice?",
    predictions:["Yes","No","Unsure"],
    evidence:(stats,baseline)=>{
      const r=deliveryReport(stats,4);
      return "Extra copies fell from "+baseline+" to "+r.duplicateDeliveries+". "+r.duplicateCount+" repeats confirmed without a second copy.";
    },
    question:"What stopped the retry from delivering twice in this simulation?",
    answers:["The worker waited longer","The recipient remembered the notification ID","The queue skipped every retry"],correct:1,
    hint:"A timeout leaves the sender uncertain. Which side knows the message was already applied?"
  },title:"Retries and idempotency",concept:"lessonRecovery",
    goal:"Keep retries on and deliver each notification only once.",
    hints:["What if the message arrived but the reply never made it back?","Which ID stays the same across attempts?","Run without a check. On the recipient, choose Notification ID and Run again. Keep Max attempts at 3 on the queue."],
    lesson:"You made delivery idempotent. The recipient records the notification ID with the first copy and confirms retries without sending another."}
],check);
