export const concepts={
  lessonIntake:{"title":"Acceptance","idea":"A service can acknowledge a message before a recipient sees it.","example":"An order confirmation is saved while email delivery is still pending.","tryIt":"Who accepted the message?"},
  lessonDelivery:{"title":"Queue lifecycle","idea":"A queue holds work until a worker takes responsibility for it. A leased message is being processed.","example":"An offline sender leaves accepted orders waiting.","tryIt":"Compare acceptance with receipt."},
  lessonBurst:{"title":"Buffering","idea":"A buffer buys time. It cannot fix a permanent shortage of processing capacity.","example":"If 10,000 arrive and 2,000 finish, roughly 8,000 still need space.","tryIt":"When does the queue peak?"},
  lessonConsumers:{"title":"Consumer capacity","idea":"Consumers share the queue. Their combined processing rate determines how fast it drains.","example":"A 2,000/s worker at quarter speed starts 500 jobs each second.","tryIt":"Compare arrivals with effective worker rate."},
  lessonRecovery:{"title":"Retries and idempotency","idea":"A lost acknowledgement may cause a retry after delivery. Idempotency means repeated attempts produce only one effect.","example":"An order email arrives once even when a worker retries it.","tryIt":"Which failures can recover?"},
  lessonFixed:{"title":"Clock boundaries","idea":"A fixed window resets at a clock boundary. Requests just before and after it use separate budgets.","example":"Ten calls at 0.95 s and ten at 1.05 s can all pass.","tryIt":"What changes at one second?"},
  lessonBucket:{"title":"Token refill","idea":"Tokens refill over time until the bucket is full. Each approved request spends one.","example":"Ten tokens per second means one token every 100 ms.","tryIt":"How many tokens are available at the start of a burst?"},
  lessonRolling:{"title":"Sliding windows","idea":"A sliding window counts recent approvals. Each approval leaves the window individually.","example":"A call at 950 ms still counts at 1,050 ms.","tryIt":"Does the clock boundary restore the whole allowance?"},
  lessonCounter:{"title":"Atomic counters","idea":"An atomic check and update prevents two servers from spending the same remaining allowance.","example":"Separate counters give Alice a fresh allowance on every server.","tryIt":"Compare counter names in the decisions."},
  lessonSave:{"title":"Storage budgets","idea":"Storage space and operations per second are separate limits.","example":"A single large dump can exceed a database budget even with no other traffic.","tryIt":"Where is the full text stored?"},
  lessonSplit:{"title":"Metadata and objects","idea":"A metadata record tells an app where the large body lives. Reads now need an extra trip.","example":"A photo service stores captions and object keys separately from images.","tryIt":"Which store should hold the bytes?"},
  lessonExpire:{"title":"Shared deadlines","idea":"A cached copy must respect the original expiration deadline even when it was filled later.","example":"Reading a ten-second paste after nine seconds leaves at most one second to cache it.","tryIt":"Do repeated reads extend the deadline?"},
  lessonDiscover:{"title":"Link discovery","idea":"The frontier holds links awaiting a fetch. Finishing one page reveals its outgoing links.","example":"The homepage reveals the guide, FAQ and blog.","tryIt":"What happens if the worker stops?"},
  lessonPace:{"title":"Host scheduling","idea":"A scheduler can hold jobs for a busy host while another host proceeds.","example":"A visit to docs.test need not delay blog.test.","tryIt":"Compare start times on each host."},
  lessonCycle:{"title":"Deduplication","idea":"Claiming a URL in one database operation prevents simultaneous discoveries from queueing it twice.","example":"Two articles can link to the same guide.","tryIt":"Which arrow leads back to the home page?"},
  lessonRetry:{"title":"Retry ownership","idea":"Retrying the original job keeps its identity. Rediscovery may be blocked by the seen store.","example":"A timeout can leave a URL marked seen even though its page is missing.","tryIt":"What happened to the guide on attempt one?"},
  path:{
    title:"Request paths",
    idea:"A client asks for something. An application decides what to do. A database remembers the result after the request ends.",
    example:"A concert fan sends a long address. The app chooses a short code and asks storage to remember the pair.",
    tryIt:"Disconnect the database. Which part of the path still works?"
  },
  persistence:{
    title:"Persistence and redirects",
    idea:"A short code is a lookup key. The database holds the destination. A 302 response tells the browser where to go next.",
    example:"A 201 response confirms creation. Opening the code later starts a separate request that reads the record.",
    tryIt:"Inspect the database and move the replay slider across the write. When does the record appear?"
  },
  capacity:{
    title:"Capacity and waiting time",
    idea:"Throughput counts successful requests per second. When work arrives faster than a component can start it, requests wait. Once its queue fills, requests fail.",
    example:"At 1,200 arrivals per second and 1,000 starts per second, roughly 200 more requests wait each second. A p95 of 300 ms means 95% of successful requests finished within 300 ms.",
    tryIt:"Compare incoming traffic with each component’s capacity. Which queue grows over time? The p95 includes earlier requests too."
  },
  cache:{
    title:"Cache misses and hits",
    idea:"A cache keeps temporary copies of popular records. A miss sends the app to storage. A hit lets it answer directly.",
    example:"A thousand people opening the same code can share one cached result. A thousand different codes might all miss.",
    tryIt:"Compare the arrows and elapsed time of two opens. Does the second request reach the database?"
  },
  freshness:{
    title:"Cache invalidation",
    idea:"Changing the original record can leave yesterday’s answer in a cache. Invalidation removes that copy so the next read gets fresh data.",
    example:"A venue changes. A fast redirect to the old venue is still wrong. TTL means time to live, the maximum remaining lifetime of a cached entry.",
    tryIt:"Try Database only on a warm cache. Compare the returned destination with the database, then clear the cached copy."
  },
  scale:{
    title:"Horizontal scaling",
    idea:"Adding servers shares work only if requests reach them. A load balancer can alternate between healthy servers. This is called round robin.",
    example:"Two apps can serve different fans at the same time. Both need access to the same link records. A shared database can still be the bottleneck.",
    tryIt:"Open one code several times and watch which app receives each request."
  },
  failover:{
    title:"Failover",
    idea:"When one server stops, a load balancer can send new work to a healthy peer. The remaining server needs enough spare capacity.",
    example:"Two servers each running at 70% cannot handle the full load alone. This simulator detects an offline server immediately.",
    tryIt:"Take one app offline, then try the shared database instead. Which dependency still has no backup?"
  },
};
export type ConceptId=keyof typeof concepts;

