import type {Experiment} from "@/components/simulator/ExperimentNotes";

export const experiments:Experiment[]=[
  {
    id:"fixed",title:"Fixed window",
    predict:"If Alice can send 10 requests per second, can 20 requests succeed in less than a second?",
    steps:["Choose Starter, then Run. One client sends ten requests just before and ten just after each reset.",
      "Select the last check before 1 s and the first one after it. Compare the allowance left.",
      "Change Window (ms) on quota to 2,000. Apply and run again. Restore 1,000 before continuing."],
    watch:"Compare the busiest rolling second with the client limit. A rolling second can start at any moment.",
    explanation:"Fixed windows reset at clock boundaries. Ten requests fit on each side of a reset even when the whole group takes less than a second. The first goal demonstrates this loophole."
  },
  {
    id:"token",title:"Token bucket",
    predict:"If the bucket holds five tokens and gains one every 100 ms, how many requests in a pair of pulses will succeed?",
    steps:["Run once with the default settings. Select a 429 and check the wait until the next token.",
      "Click quota. Keep Client limit at 10 and Window at 1,000 ms. Change Bucket size by one and Apply.",
      "Run again. Compare total approvals and the busiest second."],
    watch:"Each approval spends one token. The bucket refills even during a burst, up to its maximum size.",
    explanation:"The default bucket starts with five tokens and gains two more during each pair. A size of six lets eight through per pair. A larger bucket tolerates bigger bursts without changing the long-term refill rate."
  },
  {
    id:"sliding",title:"Sliding window",
    predict:"What happens to the second pulse if the limiter remembers the preceding 1,000 ms?",
    steps:["Choose Run. Compare the two halves of each pair.",
      "Reset run. Under Try a request, send Alice 11 quick requests. Try Bob immediately afterward.",
      "Advance 1 s and try Alice again. Reset before a timed run."],
    watch:"Inspect the retry delay. Capacity returns as individual approvals leave the window. Rejected requests do not extend the wait.",
    explanation:"The limiter tracks timestamps per client. A clock boundary does not erase earlier approvals. This exact approach uses more memory than a single fixed counter."
  },
  {
    id:"shared",title:"Shared counter",
    predict:"Two app servers each enforce 10 requests per second for Alice. What can Alice get through in total?",
    steps:["Run with the two independent limiters. Inspect the routes and busiest second.",
      "Select west. Remove west → counterB with the × button. Use Connect to and choose counterA. Leave east connected.",
      "Run again. Compare the results. Try taking the shared limiter offline to see the dependency."],
    watch:"Check that both apps appear beside one counter. The load balancer picks an app, while the counter remembers the client.",
    explanation:"Two independent counters both grant Alice ten approvals. A shared, atomic check updates the allowance before another request can spend it, even at the same simulated instant. This models a Redis-style operation. In this simulation, an unavailable counter fails the request."
  },
];
