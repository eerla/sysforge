import {scenarios} from "../../../components/learning/scenarios.ts";
type Check=Parameters<typeof scenarios>[3];

const passed:Check=(i,{stats})=>{
  if(i===0||i===3) return stats.failures===0 && stats.successes>0;
  if(i===1) return stats.failures===0 && stats.successes>0 && (stats.metrics.inbox?.finished??0)>0;
  return stats.successes>0;
};

export const learning=scenarios("chat-application","Conversation",[
  {
    id:"simple",title:"Simple chat",concept:"chatSend",
    goal:"Send a message from Alice, then fetch it for Bob. Confirm the message is stored and retrieved.",
    hints:["Alice sends, Bob fetches. Both flow through chat → store.","Run with Starter and watch the message appear in the store inspector.","Confirm the send succeeds and the fetch returns the message."],
    lesson:"Messages flow from sender through chat to storage, then to the recipient on fetch."},
  {
    id:"offline",title:"Offline messages",concept:"chatQueue",
    goal:"Take Bob offline, send messages, inspect the inbox queue, then bring Bob online and fetch. Confirm the inbox processed the messages.",
    trial:{
      target:"worker",locate:"Which component pulls queued messages for processing?",
      prompt:"Bob is offline. Alice sends 3 messages. Where do they wait before being processed?",
      prediction:["In Alice’s traffic buffer","In the inbox queue","Nowhere — they are dropped"],
      investigate:"Take bob offline, run Alice’s sends, then bring bob online and fetch. Inspect the inbox before and after.",
      question:"What happens to messages in the queue when the recipient cannot fetch?",
      choices:["They are discarded","They wait in the queue for processing","They are sent to a dead letter immediately"],correct:1,
      retry:"Take bob offline. Send messages. Bring bob online. Run again and confirm the inbox processed them.",
      repair:"Keep Bob offline during sends. Restore Bob, Run again, and fetch. Confirm the inbox drained the queue.",
      reflection:"A queue decouples senders from processors. What happens if the queue itself fills up?",
      recoveryHints:["Inspect the inbox queue depth while Bob is offline.","Connect bob to chat after he returns online.","Run and confirm the inbox processes queued messages."],
      evidence({stats}){
        if(stats.elapsedMs>=12000) return stats.successes+" sent · "+stats.failures+" failed · "+(stats.metrics.inbox?.broker?.queued??0)+" in inbox";
      }
    },
    hints:["Take bob offline before sending messages.","Run so Alice’s messages queue in the inbox.","Bring bob online and fetch. Inspect the inbox to see it processed the messages."],
    lesson:"The queue holds messages for asynchronous processing while the recipient is unavailable."},
  {
    id:"outage",title:"Chat outage",concept:"chatReconnect",
    goal:"Schedule a 3-second outage on chat. Send messages during the outage and observe the failures. Restore chat and send again. Confirm sends succeed after recovery.",
    trial:{
      target:"app",locate:"Which component stops accepting messages during an outage?",
      prompt:"The chat app goes offline for 3 seconds. What happens to messages sent during that window?",
      prediction:["They are queued and delivered later","They are lost because they cannot reach the queue","Bob fetches nothing"],
      investigate:"Take chat offline, send messages, restore chat, run again. Compare sends during the outage with sends after recovery.",
      question:"Where do messages wait while chat is unavailable?",
      choices:["In Alice’s traffic buffer","In the inbox queue (downstream of chat)","Nowhere — they fail at the offline app"],correct:2,
      retry:"Take chat offline, send messages, restore chat. Run again and confirm messages succeed after recovery.",
      repair:"Schedule a 3-second outage on chat. Send during the outage and observe failures. Restore chat and send again. Confirm sends succeed.",
      reflection:"A queue downstream of the app cannot buffer work when the app itself is down. The queue must be upstream to absorb app outages.",
      recoveryHints:["Set an outage on chat for 3000–5000 ms.","Run while chat is offline and watch failures at chat.","Restore chat and send again. Confirm messages are stored after recovery."],
      evidence({stats}){
        if(stats.elapsedMs>=12000) return stats.successes+" delivered · "+stats.failures+" failed";
      }
    },
    hints:["Take chat offline for a few seconds while messages are sent.","Observe that sends fail during the outage.","Restore chat and send again. Confirm messages are stored after recovery."],
    lesson:"Queues buffer work downstream of a component. If the entry point is unavailable, messages fail before reaching the queue."},
  {
    id:"idempotent",title:"Idempotent sends",concept:"chatOrdering",
    goal:"Send the same message key twice from Alice. Inspect the store — confirm only one record exists (overwritten). Explain why resending the same ID is idempotent.",
    hints:["Each message uses the same key, so the second write overwrites the first.","Inspect the store after two sends — you should see one record.","Explain why the database keeps one value per key."],
    lesson:"Unique message IDs make sends idempotent; a second write with the same key overwrites the previous value rather than duplicating it."},
],passed);
