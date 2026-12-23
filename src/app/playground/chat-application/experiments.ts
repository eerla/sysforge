import type { Experiment } from "@/components/simulator/ExperimentNotes";

export const experiments: Experiment[]=[
  {
    id:"baseline",title:"Baseline conversation",
    predict:"How many messages can Alice send and Bob fetch in 12 seconds?",
    steps:["Load Starter. Run with both Alice and Bob active.","Compare sent messages with fetched messages in the store inspector.","Inspect the inbox — it should process messages as the relay consumes them."],
    watch:"The chat app accepts sends, stores the message, and queues it for async processing. Bob fetches the stored message.",
    explanation:"The happy path: each send is stored in the database and queued for async processing. Each fetch reads from the database. No failures, no backlog."},
  {
    id:"offline-bob",title:"Bob goes offline",
    predict:"What happens to messages while Bob is offline?",
    steps:["Run with both clients. Take bob offline after 3 seconds.","Keep Alice sending. Watch the inbox queue grow.","Bring bob online after 6 seconds. Fetch. Confirm the inbox processed the queued messages."],
    watch:"The inbox queue holds messages while Bob is offline. The relay (worker) processes them. The store keeps the latest message under the shared key.",
    explanation:"The queue decouples senders from processors. While Bob is offline, the inbox accumulates messages and the relay processes them. The store keeps the latest message under the shared key (earlier sends overwrite it)."},
  {
    id:"chat-outage",title:"Chat server outage",
    predict:"What happens to messages sent while chat is offline?",
    steps:["Schedule an outage on chat from 3s to 6s.","Run with Alice sending throughout. Observe sends failing during the outage.","Restore chat at 6s. Send again. Confirm messages are stored after recovery."],
    watch:"While chat is offline, sends fail at the app (they cannot reach the queue downstream). After restoration, sends succeed.",
    explanation:"The chat app is the entry point. When it is offline, messages fail before reaching the inbox queue. The queue downstream cannot buffer work when the entry point is unavailable. A queue upstream of the app would be needed to absorb such outages."},
  {
    id:"slow-relay",title:"Slow async processing",
    predict:"What happens if the relay cannot keep up with the inbox?",
    steps:["Set relay capacity to 100/s (well below Alice’s send rate).","Run and watch the inbox queue depth climb.","Raise relay capacity or add another worker connected to the inbox. Run again and compare queue depth."],
    watch:"The inbox fills faster than the relay processes it. Adding workers increases total processing capacity and drains the backlog.",
    explanation:"When consumers are slower than producers, queues grow. Scaling consumers (or raising their rate) drains the backlog. The queue holds messages awaiting async processing by the relay."},
  {
    id:"duplicate-sends",title:"Duplicate message sends",
    predict:"Does sending the same message key twice create two records?",
    steps:["Manually send the same message key twice from Alice.","Inspect the store — is the value stored once or twice?","Explain why the database upsert with the same key overwrites rather than duplicates."],
    watch:"The second put with the same key replaces the first. The store holds one record per message ID.",
    explanation:"Database writes are keyed by message ID, so resending the same ID overwrites the previous record. This makes sends idempotent — the second write has the same effect as the first."}
];
