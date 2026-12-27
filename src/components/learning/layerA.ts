export type Topic={id:number;title:string;question:string;experiment:string;requires:number[];action?:string};
export const concepts:{title:string;goal:string;topics:Topic[]}[]=[
  {title:"Foundations",goal:"Follow a request and find out why it slows down.",topics:[
    {"id":1,"title":"Networking & request lifecycle","question":"What happens after you click a link?","experiment":"Follow a browser through name lookup, connection, request and response. Break one step and locate the failure.","requires":[],"action":"networking"},
    {"id":2,"title":"Requests, latency & throughput","question":"How long does one request take? How many finish each second?","experiment":"Raise incoming traffic and compare response time, completed requests and errors.","requires":[1],"action":"throughput"},
    {"id":3,"title":"Bottlenecks & capacity","question":"Which component makes everyone wait?","experiment":"Overload the server, then the database. Upgrade one and watch where the queue moves.","requires":[2],"action":"bottlenecks"},
    {"id":4,"title":"Vertical vs horizontal scaling","question":"Should you make one server bigger or add more?","experiment":"Compare equal capacity, monthly cost and the work that continues after losing a server.","requires":[3],"action":"scaling"},
  ]},
  {title:"Traffic management & performance",goal:"Share work, avoid repeated lookups and protect busy services.",topics:[
    {"id":5,"title":"Load balancing","question":"Why is one server busy while others have room?","experiment":"Switch routing strategies. Slow a server and watch where the next request goes.","requires":[4],"action":"load-balancing"},
    {"id":6,"title":"Caching","question":"Can a repeated read skip the database?","experiment":"Warm a cache, change how long entries live and disconnect it. Watch database traffic and stale reads.","requires":[2,3],"action":"caching"},
    {"id":7,"title":"Rate limiting & backpressure","question":"What should happen when requests arrive too fast?","experiment":"Compare rejecting excess work, waiting in a queue and asking the sender to slow down.","requires":[2,3],"action":"backpressure"},
  ]},
  {title:"Data & storage",goal:"Speed up reads and distribute data without losing track of changes.",topics:[
    {"id":8,"title":"Database indexing","question":"Why does finding one record take longer as a table grows?","experiment":"Compare a full scan with an index. Count records examined and the extra work on writes.","requires":[3],"action":"indexing"},
    {"id":9,"title":"Replication","question":"Why might two copies show different values?","experiment":"Add a read replica, delay its updates and read immediately after writing.","requires":[5,8],"action":"replication"},
    {"id":10,"title":"Sharding","question":"What if one database holds too much data?","experiment":"Change the partition key and observe how a popular key overloads one shard.","requires":[3,8],"action":"sharding"},
  ]},
  {title:"Distributed communication",goal:"Trace work across services and keep updates correct.",topics:[
    {"id":11,"title":"Synchronous vs asynchronous processing","question":"Does the user need to wait for every task?","experiment":"Compare a direct call with a queued task during a burst. Separate acceptance from completion.","requires":[2,7]},
    {"id":12,"title":"Message queues & workers","question":"Can workers catch up after a spike?","experiment":"Change producer and worker rates. Track queue depth, waiting time and drain time.","requires":[11]},
    {"id":13,"title":"Consistency","question":"When should readers see a new value?","experiment":"Route reads to different copies and compare waiting for fresh data with returning an older value.","requires":[9]},
    {"id":14,"title":"Concurrency","question":"What if two people reserve the last seat?","experiment":"Interleave two updates, then add a conditional write to prevent a double booking.","requires":[8]},
    {"id":15,"title":"Idempotency","question":"Can sending the same request twice cause two effects?","experiment":"Replay a timed-out order with and without a request key. Count actual orders.","requires":[11,14]},
  ]},
  {title:"Reliability & resilience",goal:"Limit failures, recover service and plan for demand.",topics:[
    {"id":16,"title":"Timeouts","question":"How long should a caller wait?","experiment":"Slow a dependency and change the deadline. Compare abandoned work and occupied connections.","requires":[2,11]},
    {"id":17,"title":"Retries","question":"Can retrying make an outage worse?","experiment":"Compare immediate retries with delayed, staggered retries. Count attempts and duplicate effects.","requires":[15,16]},
    {"id":18,"title":"Circuit breakers","question":"When should calls to a failing service stop?","experiment":"Trip a breaker and watch trial requests reopen traffic as the dependency recovers.","requires":[17]},
    {"id":19,"title":"High availability & failover","question":"Can the service survive losing a machine?","experiment":"Fail a server and then a database. Compare spare capacity, recovery time and lost writes.","requires":[4,5,9]},
    {"id":20,"title":"Observability & capacity planning","question":"Which upgrade is worth paying for?","experiment":"Use traffic, latency, errors and utilization to diagnose a bottleneck and test a change within budget.","requires":[3,12,19]},
  ]},
];
