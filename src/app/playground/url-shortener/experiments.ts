import type { Experiment } from "@/components/simulator/ExperimentNotes";

export const experiments:Experiment[]=[
  {
    id:"first",title:"Follow your first short link",
    predict:"Which component still knows the destination after a request finishes?",
    steps:["Choose Starter. Click db and look for the Sample label.",
      "Give your link a custom code and choose Create link. Move the replay slider back and forth across the database write.",
      "Choose Open link. Follow the arrows back to the client. Then try a code you never created."],
    watch:"Find the exact step where your record appears. Compare the successful redirect with the red 404 response.",
    explanation:"The app translates the code using a database record. The first write saves it. Opening a missing code still reaches the database, but there is no destination to return."
  },
  {
    id:"cache",title:"Why open the same link twice?",
    predict:"Will a cache make the very first lookup faster?",
    steps:["Choose Starter and create a link. Add Cache from Components.",
      "Select api. Under Connect to, choose the cache. Keep the database wire.",
      "Select the cache and open the same link twice. Compare the replay paths."],
    watch:"A miss means the cache has no usable copy. A hit means it can answer. Check the remaining TTL, the time until that copy expires.",
    explanation:"A cold cache adds a lookup and a fill. The second open can skip the database. Try One-use tickets under Run to see what changes when keys rarely repeat."
  },
  {
    id:"stale",title:"Can a fast answer be wrong?",
    predict:"If only the database changes, where will the next redirect go?",
    steps:["Start with a connected cache and open your link to fill it.",
      "Edit Destination URL, select Database only and choose Update destination. Open the same code.",
      "Choose Invalidate caches and open again. Repeat with Database + invalidate caches."],
    watch:"Compare the two stored destinations. For expiry instead, warm the cache, choose Wait for TTL, update again and advance to the next expiry.",
    explanation:"The cached copy can outlive a database change. Invalidation removes it and forces a fresh read. Deleting the link also removes the database record, so the next open returns 404."
  },
  {
    id:"slow",title:"Find the bottleneck during a slowdown",
    predict:"Could every completed request succeed and the design still miss its goal?",
    steps:["Choose Starter and Default load. Open Resilience test, choose Database slowdown and Run test.",
      "Inspect the queue at 15 seconds and the slow completions during recovery.",
      "Add a cache and connect api to it. Run the same test again, then switch to Mixed writes and repeat."],
    watch:"The test uses a separate copy. Compare p95, the time within which 95% of successful requests finish, with the 200 ms target. Check pending requests and cost too.",
    explanation:"A slow database can keep work waiting after capacity returns. Caching saves repeated reads. Every new link still needs a write, so heavier writes can overwhelm the same design."
  },
  {
    id:"restart",title:"Restart a warm cache",
    predict:"Will redirects reach the database while the connected cache is offline?",
    steps:["Choose Starter and Default load. Add a cache and connect api to it.",
      "Open Resilience test and run Cache restart.",
      "Compare failures during the incident with cache misses after recovery."],
    watch:"Compare the baseline and recovery windows. Which requests can still finish while the cache is down?",
    explanation:"This model has no automatic fallback for an offline dependency. Redirects need the configured cache. Creates go straight to storage. The restarted cache is empty and must warm up again."
  },
  {
    id:"outage",title:"Does a spare server help?",
    predict:"If you add a second server, who decides which server gets the next request?",
    steps:["Choose Starter. Add Application server and run Server outage against api in Resilience test.",
      "Add Load balancer. Select fans and remove the fans → api wire. Connect fans to the balancer.",
      "Connect the balancer to both apps and the second app to db. Run the same outage against api again."],
    watch:"Compare failed requests and provisioned units. Try Simple intake in the Notification System and predict which server loss will hurt more.",
    explanation:"An unwired spare costs capacity but receives no work. A balancer can direct new requests to the surviving app. Requests already in flight can still fail."
  }
];
