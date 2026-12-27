> **Historical snapshot.** For the current version see [the active document](../playground-todo.md) and [beta status](../README.md). Earlier instructions, checklists and priorities are preserved for context only.

# Playground challenge TODO

## Beginner beta · Feature freeze for learner validation

Keep the ten concept experiments and five beginner labs in scope. Pause new content and features while running the [beginner study](../beginner-usability.md). Record blockers before changing the design.

| Lab | Challenge | What to observe |
| --- | --- | --- |
| URL Shortener | /summer goes viral | Can learners explain how a faster app changes database demand? |
| Rate Limiter | Protect a busy API | Can they tell intentional limits from service errors? |
| Pastebin | A paste goes viral | Can they explain why repeated reads can bypass object storage? |
| Notification System | Flash sale delivery | Can they tell acceptance from delivery? |
| Web Crawler | Crawl without overwhelming hosts | Can they distinguish pacing, duplicate visits and retries? |

Start from Labs. Ask learners to find Challenge, test Starter, explain the result, change one thing and retest without coaching. Record where they first need help and whether they can explain the change. A passing score alone does not demonstrate understanding.

URL Shortener shares its canvas across modes. The other four labs use a separate challenge draft because their available components vary by scenario. Switching those workspaces resets live simulations. All challenge attempts use fixed workloads, fresh data and illustrative budgets.

## Phase D · Beginner usability

- [x] Prepare the [moderated study, learner cards and scorecard](../beginner-usability.md).
- [ ] Pilot the tasks, observe five beginners and rank recurring blockers.
- [ ] Retest the highest-priority fixes with fresh learners before expanding the path.

This backlog complements the [master curriculum](../sysforge_master_blueprint.md) and follows the [simulation plan](../simulation-platform-plan.md). Difficulty estimates describe the concepts a simulation needs. Build priority favors reuse. A checkbox tracks a working shared playground, independently of standalone labs or learner validation.

## Scenario design

Give each challenge three or four increasingly difficult scenarios on the same editable graph. Start with a working request, then change demand, constrain a resource or inject a failure. Let learners attempt any scenario independently. Keep the guide optional and explanations hidden until requested.

- [ ] For each scenario, define the starting state, workload, observation window, success criteria and what happens to unfinished work.
- [ ] Ask for a prediction. Show measured results, a recovery path and a counterexample where the same mitigation fails.
- [ ] Reuse the existing registry, canvas, inspector and engine. Introduce a component only when an experiment requires independent state, capacity or wiring. Treat algorithms and policies as settings when possible.
- [ ] Validate the lesson with an unfamiliar workload and record where learners needed help.

## Beginner experience

- [x] Phase A · URL Shortener now has nine missions, optional concept cards, progressive hints and run-local checks.
- [x] Phase B · Guided missions, concepts and hints across all five beginner playgrounds. Added storage budgets, a recipient inbox, quota visualizations and a linked site graph.
- [x] Phase C · Labs tracks 25 beginner missions, browser-local progress, application capacity estimates and repeatable architecture comparisons.
- [x] Phases E and F · Predictions, diagnosis and recovery on selected missions, architecture-first workspace, persistent controls, inspector feedback and saved drafts.
- [x] Integrated Challenge mode across the five beginner labs. See the [product guide](../product-guide.md) for test inputs, pass criteria and cost limits.
- [x] Replaced lab-level links with Labs and progress. Legacy links forward to current destinations. See the [route inventory](../navigation.md).

## Bite-sized theory lessons · expansion

- [ ] Add optional short lessons linked to experiments and reusable component guides. Start with throughput versus latency, queue backpressure, rate versus burst size, atomic operations and cache invalidation.
- [ ] Keep each lesson to one concept, one concrete example, one prediction and a link to an experiment that tests it. Let learners open it without resetting the current design.

## Build order

This table preserves the original ordering rationale. Items 1–5 are in the frozen beta. Items 6–7 have intermediate guided implementations. The rest are candidates. File Storage, API Gateway and Search Autocomplete have prototype pages only. Expansion awaits the [validation decision](../README.md).

| Order | Challenge | Capabilities to reuse or add |
| --- | --- | --- |
| 1 | URL Shortener | Existing traffic generator, balancer, app, database and cache |
| 2 | Notification System | Extend intake with a message queue and worker |
| 3 | Rate Limiter | Token bucket policy and shared atomic counter |
| 4 | Pastebin | Object storage and expiration rules |
| 5 | Web Crawler | Scheduling and a deduplication store using existing storage where possible |
| 6 | Chat Application | WebSocket gateway and message broker semantics |
| 7 | News Feed | Fan-out using existing workers and feed caching |
| 8 | File Storage | Chunk storage and metadata service |
| 9 | Video Streaming | CDN and transcoding workers |
| 10 | Ride-Hailing | Geospatial index and location stream |

## Challenge checklist and draft scenario sequences

### Level 1 · Beginner

- [x] 01 URL Shortener (TinyURL) — create and redirect → repeated reads and stale caches → load balancing during an outage → database slowdown under mixed writes.
- [x] 02 [Rate Limiter](../../src/app/playground/rate-limiter/page.tsx) — fixed-window boundary burst → token bucket → sliding window → shared Redis-style atomic counter across servers.
- [x] 03 [Pastebin](../../src/app/playground/pastebin/page.tsx) — store a paste with a unique ID → separate metadata and object storage → expire a paste with cached copies.
- [x] 04 Notification System — simple intake → asynchronous delivery → traffic spike → slow workers → worker failure. See the experiment plan below.
- [x] 05 [Web Crawler](../../src/app/playground/web-crawler/page.tsx) — queue discovered links → schedule per-host fetches → deduplicate cyclic links → recover stalled fetches.

### Level 2 · Intermediate

- [x] 06 Chat Application — four guided missions covering persistence, offline messages, outage and idempotent sends. Outside the beginner study.
- [x] 07 News Feed — four guided missions covering assembly on read, fan-out, caching and a celebrity post. Outside the beginner study.
- [ ] 08 File Storage (Dropbox) — upload an object → chunk and resume → synchronize metadata → resolve concurrent updates.
- [ ] 09 API Gateway — route requests → authenticate clients → throttle noisy tenants → isolate an unavailable backend.
- [ ] 10 Search Autocomplete (Google) — prefix lookup with a trie → cache popular prefixes → refresh the index during traffic.

### Level 3 · Advanced

- [ ] 11 Video Streaming (YouTube) — store and play video → encode multiple qualities → serve through a CDN → handle a cold regional cache.
- [ ] 12 Photo Sharing (Instagram) — upload media → process thumbnails → publish to feeds → cache a viral photo.
- [ ] 13 Ride-Hailing (Uber) — index nearby drivers → stream location changes → handle stale positions → resolve competing matches.
- [ ] 14 Distributed Job Scheduler — schedule due jobs → distribute leases → retry failed jobs → recover a lost scheduler.
- [ ] 15 E-commerce (Amazon) — reserve inventory → transact checkout → handle concurrent buyers → reconcile inconsistent orders.

### Level 4 · Expert

- [ ] 16 Payment System (Stripe) — record a transaction → retry with idempotency → handle ambiguous outcomes → reconcile the ledger.
- [ ] 17 Distributed Message Queue (Kafka) — partition messages → preserve ordering per partition → replicate logs → recover after leader failure.
- [ ] 18 Distributed Cache (Redis) — shard keys → compare eviction policies → rebalance hot shards → inspect stale replicas.
- [ ] 19 Distributed Database — partition data → replicate writes → compare consistency during a partition → explore consensus and leader recovery.
- [ ] 20 Global CDN — route to an edge → warm regional caches → invalidate globally → reroute around regional failures.

## Notification System · implemented scenarios

The [Notification System](../../src/app/playground/notifications/page.tsx) starts with an inbox write. Scenarios 2–5 acknowledge queue admission and track completion separately, with 12 seconds of arrivals followed by 2 seconds to drain. Switching resets the simulation. Intake retains its own graph and the delivery scenarios share another. Both layouts and notes retain their original storage keys.

| Scenario | Learner decision | Evidence to inspect |
| --- | --- | --- |
| 1. Simple intake | Publish a message to an inbox. Take a server or the inbox offline. | Follow the write and acknowledgement. Identify what must happen next for a recipient to get the message. |
| 2. Asynchronous delivery | Sustain 1,000 notifications/s. Determine when to acknowledge acceptance and when to mark delivery complete. | Compare accepted and delivered counts, pending work and end-to-end latency. |
| 3. Traffic spike | Increase to 10,000/s for a bounded burst, then return to baseline. Choose a queue capacity. | Measure peak depth, rejected submissions, oldest message age and time to drain. Compare with sustained overload. |
| 4. Slow workers | Reduce worker throughput and scale consumers while holding arrivals steady. | Compare arrival and completion rates, backlog slope and added capacity. |
| 5. Worker failure | Stop a worker mid-task, restore it and inject a permanently failing task. Set retry limits and route exhausted work to a dead-letter queue. | Inspect redelivery, duplicates, retry attempts, successful recovery and quarantined tasks. Compare transient and permanent faults. |

- [x] Separate client acceptance from final delivery in metrics and the manual message timeline. Count logical messages separately from retry attempts.
- [x] Model a bounded queue and independently configurable workers with a simulated destination.
- [x] Add bounded retries and a dead-letter list on each queue. Keep the latest 20 dead letters visible for inspection.
- [x] Test deterministic replay, backlog recovery, duplicate handling and conservation of messages across queued, in-flight, delivered and dead-letter states.

Starter offers 1,000/s to an app and queue provisioned for 12,000/s each. The queue reserves 10,000 slots across ready, leased and retrying tasks. Each worker starts up to 2,000/s with a 20 ms service delay. Workers pull from connected queues and can prefetch. An interrupted lease consumes an attempt. The default policy allows three total attempts with 250 ms between failures and requeueing. The recipient suppresses repeat effects for the same logical task after a lost acknowledgement. Independent publishes are separate tasks.

The spike multiplies source capacity by ten from 2 to 3 s. Slow workers run at one quarter of configured capacity. The failure exercise stops the first connected online worker from 3 to 5 s. Each block of 1,000 submissions per source includes nine temporary failures, one lost acknowledgement and one permanent failure. Removing a queue moves its unfinished work to the run’s dead-letter history. No real messages leave the browser.
