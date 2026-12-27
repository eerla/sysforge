# SysForge · Layer A curriculum and delivery plan

**Current handoff · 10 of 20 live.** Levels 1–3 are implemented. See the [implementation guide](layer-a-build-guide.md) for scope and tests. **Database indexing (#8)** opens Level 3. **Replication (#9)** is live. **Sharding (#10)** completes Level 3. Next is synchronous vs asynchronous processing (#11).

The [roadmap data](../src/components/learning/layerA.ts) controls order, prerequisites and launch links. The [homepage map](../src/components/learning/ConceptMap.tsx) renders it. Use this document for teaching intent. Resolve any mismatch against the actual routes before changing either source. Older track lists, the six-level blueprint and the playground backlog are not the Layer A build queue.

Layer A builds intuition about one concept at a time. Layer B combines concepts in application labs. Layer C asks learners to meet engineering constraints. The existing six-level lab journey keeps its own progress and deep links. This five-level path replaces the concept sequence in earlier planning documents. The topic audit remains a reference.

## How to use this plan

Numbers suggest a learning order. Prerequisites describe useful knowledge, never locks. Each question is the outcome a learner should be able to explain from an observation. Target 5–10 minutes per concept. A primer is an existing short activity from the URL shortener journey. It does not count as a finished standalone experiment. Live means the standalone experiment can run today. Planned entries describe future work.

## 1. Foundations

Follow a request and find out why it slows down.

| # | Concept | Builds on | Question to answer | Hands-on experiment | Status |
|---|---|---|---|---|---|
| 1 | Networking & request lifecycle | None | What happens after you click a link? | Follow a browser through name lookup, connection, request and response. Break one step and locate the failure. | [Live](/experiments/networking) · includes primer 0A |
| 2 | Requests, latency & throughput | 1 | How long does one request take? How many finish each second? | Raise incoming traffic and compare response time, completed requests and errors. | [Live](/experiments/throughput) · inline check shares progress key 0C |
| 3 | Bottlenecks & capacity | 2 | Which component makes everyone wait? | Overload the server, then the database. Upgrade one and watch where the queue moves. | [Live](/experiments/bottlenecks) |
| 4 | Vertical vs horizontal scaling | 3 | Should you make one server bigger or add more? | Compare equal capacity, monthly cost and the work that continues after losing a server. | [Live](/experiments/scaling) |

## 2. Traffic management & performance

Share work, avoid repeated lookups and protect busy services.

| # | Concept | Builds on | Question to answer | Hands-on experiment | Status |
|---|---|---|---|---|---|
| 5 | Load balancing | 4 | Why is one server busy while others have room? | Switch routing strategies. Slow a server and watch where the next request goes. | [Live](/experiments/load-balancing) |
| 6 | Caching | 2, 3 | Can a repeated read skip the database? | Warm a cache, change how long entries live and disconnect it. Watch database traffic and stale reads. | [Live](/experiments/caching) |
| 7 | Rate limiting & backpressure | 2, 3 | What should happen when requests arrive too fast? | Compare rejecting excess work, waiting in a queue and asking the sender to slow down. | [Live](/experiments/backpressure) |

## 3. Data & storage

Speed up reads and distribute data without losing track of changes.

| # | Concept | Builds on | Question to answer | Hands-on experiment | Status |
|---|---|---|---|---|---|
| 8 | Database indexing | 3 | Why does finding one record take longer as a table grows? | Compare a full scan with an index. Count records examined and the extra work on writes. | [Live](/experiments/indexing) |
| 9 | Replication | 5, 8 | Why might two copies show different values? | Add a read replica, delay its updates and read immediately after writing. | [Live](/experiments/replication) |
| 10 | Sharding | 3, 8 | What if one database holds too much data? | Change the partition key and observe how a popular key overloads one shard. | [Live](/experiments/sharding) |

## 4. Distributed communication

Trace work across services and keep updates correct.

| # | Concept | Builds on | Question to answer | Hands-on experiment | Status |
|---|---|---|---|---|---|
| 11 | Synchronous vs asynchronous processing | 2, 7 | Does the user need to wait for every task? | Compare a direct call with a queued task during a burst. Separate acceptance from completion. | Planned |
| 12 | Message queues & workers | 11 | Can workers catch up after a spike? | Change producer and worker rates. Track queue depth, waiting time and drain time. | Planned |
| 13 | Consistency | 9 | When should readers see a new value? | Route reads to different copies and compare waiting for fresh data with returning an older value. | Planned |
| 14 | Concurrency | 8 | What if two people reserve the last seat? | Interleave two updates, then add a conditional write to prevent a double booking. | Planned |
| 15 | Idempotency | 11, 14 | Can sending the same request twice cause two effects? | Replay a timed-out order with and without a request key. Count actual orders. | Planned |

## 5. Reliability & resilience

Limit failures, recover service and plan for demand.

| # | Concept | Builds on | Question to answer | Hands-on experiment | Status |
|---|---|---|---|---|---|
| 16 | Timeouts | 2, 11 | How long should a caller wait? | Slow a dependency and change the deadline. Compare abandoned work and occupied connections. | Planned |
| 17 | Retries | 15, 16 | Can retrying make an outage worse? | Compare immediate retries with delayed, staggered retries. Count attempts and duplicate effects. | Planned |
| 18 | Circuit breakers | 17 | When should calls to a failing service stop? | Trip a breaker and watch trial requests reopen traffic as the dependency recovers. | Planned |
| 19 | High availability & failover | 4, 5, 9 | Can the service survive losing a machine? | Fail a server and then a database. Compare spare capacity, recovery time and lost writes. | Planned |
| 20 | Observability & capacity planning | 3, 12, 19 | Which upgrade is worth paying for? | Use traffic, latency, errors and utilization to diagnose a bottleneck and test a change within budget. | Planned |

## Delivery order

1. **Delivered.** The 20-entry roadmap and experiments 1–6 are live. Preserve /practice/path, existing progress, saved comparisons and bookmarks.
2. **Review before extending.** Use the [Bottlenecks walkthrough](layer-a-build-guide.md#bottlenecks-walkthrough) as a regression case. A browser walkthrough is not evidence of mastery by real beginners.
3. **Reuse proven patterns.** Share controls, explanations, traces or progress only where two experiments demonstrate the same need. Avoid a prerequisite platform rewrite. Keep the engine independent of lessons.
4. **Complete Levels 2–5.** Deliver 6–7, then 8–10, 11–15 and 16–20. At each level, run the beginner usability tasks with new learners. Record where they needed help, what they predicted and what they could explain afterward. Resolve misleading feedback before extending that interaction.
5. **Connect application labs and challenges.** Add links both ways, starting with URL Shortener and concepts 1–6. Preserve return context. Keep budget, pass/fail and multi-component missions optional. Do not infer concept mastery from a page visit or a completed application lab.

## Definition of done for an experiment

- Start from a working example or a visible, diagnosable problem. Give one question and one obvious action.
- Explain new terms where encountered. Offer a small example and a reason to use the idea. Avoid mandatory tours, quizzes and separate theory prerequisites.
- Let learners vary one factor, observe a measured consequence and undo or reset. Explain what stays fixed. Show individual decisions where speed hides cause and effect.
- Use the existing engine when appropriate. Keep model assumptions visible and distinguish illustrative prices from real quotations. Test normal operation, overload or failure, and recovery.
- Verify that a first-time learner can predict a change, explain the observed result and name a trade-off without following instructions. Use the existing beginner scorecard as a starting point.
- Update the roadmap data in src/components/learning/layerA.ts and this plan together. Never advertise an unavailable route.
