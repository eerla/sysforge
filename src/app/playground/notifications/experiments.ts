import type { Experiment } from "@/components/simulator/ExperimentNotes";

export const experiments:Experiment[]=[
  {
    id:"basic",title:"Asynchronous delivery",
    predict:"Does the caller have to wait for a worker to finish?",
    steps:["Load Starter. Select outbox. In Try one message, publish a sample.",
      "Compare Accepted with Delivered. Advance 25 ms and inspect the message history.",
      "Reset run and choose Run. Try again with the queue → worker wire removed."],
    watch:"A publish finishes at acceptance. Delivery takes another step. A leased message belongs to a worker until it finishes or is interrupted.",
    explanation:"A queue can accept work even when no worker is connected. Messages wait in the buffer. Once the buffer fills, new publishes fail."
  },
  {
    id:"burst",title:"Traffic spike",
    predict:"Can a 2,000/s worker handle a one-second burst of 10,000/s?",
    steps:["Choose Traffic spike and Run with Starter. Check the queue graph around 3 s.",
      "Select outbox and lower Buffer slots to 3,000. Apply, then Run again.",
      "Restore 10,000 slots. Try adding a worker and connecting outbox to it."],
    watch:"Compare rejections, the oldest outstanding message and time to clear the ready queue. A shorter queue can mean lost work.",
    explanation:"Roughly 8,000 extra messages accumulate. After the burst, a worker completing 2,000/s has about 1,000/s left after new arrivals. A buffer buys time during a short burst."
  },
  {
    id:"slow",title:"Slow workers",
    predict:"Will doubling the buffer fix sustained overload?",
    steps:["Choose Slow workers and Run. Compare accepted and delivered counts.",
      "Add Worker from Components. Select outbox and use Connect to to attach the new worker.",
      "Reset run and repeat. Try a third worker or change Prefetch to see how much work is leased."],
    watch:"Each worker runs at a quarter of configured capacity. Inspect the rate on its card and the ready queue slope.",
    explanation:"One default worker runs at 500/s here. Two can keep up with 1,000/s. To shrink an existing backlog while traffic continues, total delivery capacity must exceed arrivals."
  },
  {
    id:"failure",title:"Worker failure",
    predict:"How can a retry deliver a notification twice?",
    steps:["Run Worker failure without a recipient check. Watch a notification arrive twice.",
      "Choose Attempt ID and Run again. Does the second copy still arrive?",
      "Try Notification ID. Compare inbox copies with confirmations."],
    watch:"A lost acknowledgement means the message arrived but the worker missed the reply. Dead letters hold tasks that exhausted their attempts.",
    explanation:"Retries recover temporary failures. Recording the notification ID with the first delivery lets the recipient recognize a repeat even when a different worker retries it."
  }
];
