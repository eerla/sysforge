# Layer A · Experiment design and implementation guide

**Frozen for [learner validation](README.md).** This is implementation reference material for future approved work.

Read [the roadmap](layer-a-curriculum.md) and the repository [instructions](../AGENTS.md) first. This is a handoff for **one requested experiment at a time**. Sections 11–20 are proposed designs and deterministic test fixtures, not shipped behavior or production benchmarks. Follow later user decisions and update the affected brief when they change.

## Product boundary

A beginner should be able to make a prediction, change one thing, see what happened, undo it and explain why the result changed. The goal is to discover why a design exists. Each experiment should take roughly 5–10 minutes.

- **A · Concepts.** Start with a working, prewired example. One question, one clear first action, one visible consequence. Preserve free exploration. No mandatory walkthrough, diagram construction, quiz gate, budget challenge or prerequisite lock.
- **B · System design labs.** Keep architecture construction, Guided Build, Sandbox, missions and manual saves in the playground. See the [current architecture](simulation-platform-plan.md). Reuse its models without bringing its entire interface into a concept.
- **C · Engineering challenges.** The five beginner playgrounds expose fixed engineering tests in Challenge mode. Keep scored performance, cost and reliability constraints there. A short comparison in A can illustrate cost without scoring a design.
- Preserve existing routes, scenarios, local storage and unrelated work. No new navigation hierarchy, global state migration, external service, package or generic framework just to ship a lesson. If a model needs new shared behavior, describe the missing capability, implement the smallest general primitive in scope and regression-test consumers. Never branch the engine on a lesson ID.

## First screen and interaction contract

1. Use the existing experiment layout. Roadmap return link to the correct concept anchor, title, one sentence connecting to prior knowledge and one concrete question. Keep the same short link while it makes sense. Switch stories when a seat, order or job better demonstrates correctness.
2. Put the primary action close to its result. Show the path and destination in words, direction arrows and text states. When changing a line, show its size **and direction**. Keep the action, changed metric and interpretation visible together on a typical laptop. Stack in reading order on phones. Use native controls, visible keyboard focus, text alongside color, reduced motion and no automatic focus jumps.
3. Start with one request or a stable baseline. Label units and windows. Separate the offered rate, work started, successful replies, failures and outstanding work. Label latency as a mean or percentile and identify which requests count. Never display a partial second as a complete per-second measurement. Count time in simulation ticks. Pause freezes that clock. Document if edits resume it. Provide a step action when speed hides the cause.
4. Preserve in-flight work across live edits. Reset only the experiment on explicit reset. State clearly when a comparison starts fresh. For a fair comparison replay the same workload, timing, seed and failure. Keep a before value long enough to read it. Distinguish the transition from the settled result.
5. Offer the **observation first**, a short explanation after a change and optional deeper detail. Use ordinary language before technical names. A useful check asks what will happen in a different case. Keep it optional with feedback and retry. Avoid a separate “Review primer” step. Never mark mastery on page load. Networking still uses foundation 0A. Throughput shares 0C with the original lab. Do not reuse those IDs for new topics.
6. Finish with a way back and a link to the next live concept. For planned items use the roadmap preview with explicit planned wording. Keep detailed history, formulas, assumptions and alternate scenarios collapsed. Stop when the learner can explain the trade-off.

## Implementation map

Paths below are relative to the repository root.

| Concern | Start here | Boundary |
|---|---|---|
| Entry points | `src/components/learning/layerA.ts`, `ConceptMap.tsx`, `BeginnerPath.tsx` in that directory | Keep numeric IDs and prerequisites. Set action to the slug only after the page exists. Check homepage, labs index and adjacent experiments. |
| View | `src/app/experiments/<slug>/page.tsx` and scoped CSS | Follow nearby client components. Render snapshots and issue commands. No fabricated metrics, duplicate timers or simulation mutation inside React render/state updater functions. Clean up intervals on pause, reset and unmount. |
| Model | `src/simulation/bottlenecks.ts`, `throughput.ts`, `balancing.ts`, `networking.ts` | Put configuration, deterministic inputs, measurements and derived explanations in a testable adapter. Prefer the shared engine for traffic. A focused deterministic model is appropriate for algorithm steps the engine cannot represent. Label its assumptions. |
| Runtime | `src/simulation/engine.ts`, `types.ts`, `components.ts`, `guides.ts`, `challenges.ts` | Reuse createSimulation, registry and challenge workflows. Check existing component behavior before adding types. Separate visual state from instance configuration and runtime state. Give any genuinely new reusable component a guide. |
| State | `src/components/learning/history.ts`, `Primer.tsx`, `firstJourney.ts` | Browser history is shared. Default to ephemeral experiment state. Keep older primers, progress records and saves compatible. |
| Coverage | `src/simulation/conceptPath.test.mjs`, `bottlenecks.test.mjs`, `throughput.test.mjs` | Use Node tests next to adapters. Assert measured outcomes, including misleading intermediate states, rather than checking page text alone. |

Use `snapshot()` before and after a measurement interval. Counters accumulate, so take differences. Backlog is a current gauge. Successful responses can exceed new arrivals while old work drains. Use `advance(ms, false)` to pass simulated time without new traffic. `send(source, request)` advances the clock for one trace, and pending jobs can also finish. Isolate manual and load runs. `edit(graph)` preserves retained nodes and work where supported. Removing a node is a different intervention from disconnecting an edge or calling `setOnline`. Test each behavior before naming it in the UI.

## Bottlenecks walkthrough

Browser review of #3, with no hint panels opened. This is an AI walkthrough, not a learner study. Reproduce from Reset.

| Action | Evidence | Interpretation |
|---|---|---|
| Start at 800/s | 800 replies/s, 100 ms, both lines empty | Establish normal behavior. |
| Raise to 2,000/s and let the line fill | App starts 1,000/s. Database starts 1,000 of 1,500/s. App line caps at 3,000 and 1,000/s are rejected. | The database still has room. A full line can stop growing while requests fail. |
| Upgrade database first | Database capacity rises to 2,500/s. Throughput stays at 1,000/s. | The app cannot feed the extra capacity. |
| Restore database, then upgrade app | In one transition the app had 2,499 waiting, down 501. Database had 962 waiting, up 962. Throughput settles at 1,500/s. | The longest line can be old work. Compare changes and capacity before diagnosing. |
| Upgrade database too | Old requests can finish faster than arrivals. Eventually both lines clear, 2,000/s finish at 100 ms, zero rejections. | Distinguish recovery from the first improved second. |
| Reset, choose 1,200/s, upgrade only the app | 1,200 replies/s, no queue after recovery | One upgrade suffices at this demand. |

**Observation to validate after the freeze.** The current explanation names the limiting stage immediately. A learner can follow it without diagnosing independently. Consider showing “Which line is growing?” before revealing the cause, and label “Started / capacity” as “Started this second / maximum”. Try the 1,200/s case as a prediction with real beginners. The lower capacity sets the sustained limit here because each request visits both stages once. That shortcut breaks as soon as a cache skips a stage.

## 6 · Caching — live

**Replay reference.** See `src/components/simulator/RequestReplay.tsx` and `cacheFrames` in `src/simulation/caching.ts`. Send each operation once. Give the replay hook an ordered list of stops with node ID, caption, optional error flag and the recorded state for that instant. Render from the current stop while replaying. Use stable edges and matching data-node attributes on cards. Keep narration and HTTP presentation in the lesson. In this lesson cache unavailability maps to a simulated 503. Reset or finish before changing the live graph. The copy clock runs on demand, separate from playback speed. Test backward stepping over a write, failure returns and unchanged engine counters after replay.

Live at `/experiments/caching`. The app fails on an offline cache until the learner bypasses or restores it. Traffic comparison runs separately. See #7 for the next live experiment. **Question:** If everyone opens the same link, why ask the database every time?

- Start with the same /summer → example.com/beach mapping. Show browser → app, with cache and database as separate destinations of the app. Explain a cache as a fast temporary copy. Use a single “Open /summer” action. Show the returned destination, whether the database was asked and elapsed time. Keep the real database visible on a cache hit.
- **Baseline and repeat.** Start with cache bypassed. Enable an empty cache and open twice. Animate the actual lookup, miss, database read and fill, then a hit skipping the database. A cold lookup can take longer. A miss is normal. Keep route steps inspectable with motion disabled.
- **Change one fact.** Under “What if the destination changes?”, write /winter only to the database, label this deliberate policy and compare both values. Let the learner clear just the copy or advance time to expiry. Show remaining lifetime in seconds and explain TTL as time to live. Offer 5 s and 30 s for the next fill. Do not retroactively retime saved entries. No cache management console.
- **Optional load comparison.** Replay 2,000 reads/s for 10 seconds against app 2,500/s, database 1,500/s, cache 10,000 operations/s. Use one hot key, the same delays and initial database in each trial. Compare bypass and an explicitly prewarmed copy with 30 s lifetime. Exclude warm-up from deltas. Show database reads/s, successful replies/s, line depth and failed requests. Count cache hits divided by hits plus misses only when there were lookups. A hot-key demo cannot establish the hit rate of a real workload.
- **Failure and recovery.** Contrast explicit bypass with an unavailable cache. Inspect actual traces before claiming fallback. If fallback is a deliberate policy, show the app choosing the database and watch its line grow. Restore the cache and observe recovery. Never imply every cache failure automatically falls back.
- **Reuse.** Start from `urlShortener` in `challenges.ts`, override generated traffic to redirect key `summer`, seed only the database. Keep traffic → app and app → database. Add app → cache when enabled. Use `send` with redirect, update using strategy `database`, and invalidate. Use `contents(id)`, trace steps, cache hits/misses and database counter deltas. `ttlMs` is applied on write. Keep this experiment’s database-only change separate from the lab’s default invalidation strategy.
- **Tests before publishing.** Bypass reads the database. Cold then warm produces one miss, one hit and one database lookup across the pair. Database-only update yields an old hit before expiry. Invalidation preserves the database. Expiry or invalidation makes the next read fetch the new value. Assert offline behavior, recovery, identical reset and no load counters leaking into manual results. A beginner should predict which copy answers the next click and the price of keeping it longer.
- **Out of scope.** Multiple caches, eviction policy comparison, stampede prevention, replica lag, extra infrastructure editors. Keep those in existing labs or later proposals.

## 7–10 · Other live experiments

Concepts 7–10 are live. Synchronous vs asynchronous processing (#11) is a candidate after validation. Each later row is a single future slice. The numbers define reproducible teaching examples. Calculate results from the model. Where a proposed feature is missing, test a small adapter before expanding shared infrastructure. Use the [roadmap](layer-a-curriculum.md) for prerequisites.

### Traffic management

**7 · Rate limiting & backpressure** (`backpressure`). Live at /experiments/backpressure. Keep /summer warm. The default sends 5,000 intended clicks/s for four seconds to an app starting 2,000/s. Change demand, capacity and bounded queue size independently. Preserve both original presets. Compare runs with the same traffic and app capacity. Record counts at second four and the final outcome after drain. Accept all reserves room for this burst. A shared token bucket refuses excess clicks with 429. A full service queue returns 503. A cooperating sender uses millisecond credits and holds work locally. Test finite storage (2,000 waiting places) and ignored signals separately.

Use `src/simulation/backpressure.ts` with the engine’s optional onFinish observer. Match successful requests to original click times, including time before submission. Show lost-before-submission separately from service rejection. Average only successful visits. Measure completion at the final recorded outcome, not the tick boundary. Replay uses recorded visitor IDs and timestamps with a simplified warm-cache path. Moving dots illustrate traffic, not individual counts. Regression cases: default Accept all and cooperative backpressure both average 3,005 ms. Rate limiting admits 8,000 at 5 ms. At 2,500/s with capacity 2,000/s, a 2,000-place buffer fits the spike exactly. Halving it rejects 1,000. Keep algorithm comparisons in the application lab.

### Data and storage

| Live experiment | Starting state and action | Model and acceptance test | Stop before |
|---|---|---|---|
| 8 · [Indexing](http://localhost:3000/experiments/indexing) · live | Look up /summer in the last row of 12, 100 or 10,000 links. Compare /bay at the start and /missing. Toggle a sorted index. Insert a new link. | Use a deterministic scan and binary search over index keys. Count actual comparisons and index maintenance separately. Same result for present and absent keys, fewer comparisons for the large last-key lookup, extra write work. | Inventing disk latency or claiming binary search models a production database engine. |
| 9 · [Replication](http://localhost:3000/experiments/replication) · live | Start with /summer on the primary. Add a replica and compare one-second read bursts independently of the manual clock. Update the primary, read either copy and step through 0 or 3 s propagation delay. Open /summer twice under alternating and primary-only routing. Compare confirming immediately after the primary writes with waiting for both copies. | Track versioned writes with simulated apply times and per-node reads. The delayed replica returns the prior value until applied. Both agree after catch-up. Writes still go to the primary. The wait adds the simulated copy delay to the measured primary request. Replay never advances routing or the copy clock. Show traffic utilization per node and compare backlog against the same primary-only burst. | Elections or quorum protocols. |
| 10 · [Sharding](http://localhost:3000/experiments/sharding) · live | Route 100 distinct links across two stores. Compare owner ID and short code as keys. Give one owner 80 links, then make one link account for 80% of reads. | Compare one store with two writable shards. Use deterministic routing and the same 1,600 requests per run, paced evenly per store. Manual edits persist across layout snapshots. Show stored keys, requests and queues per shard. Totals reconcile. A better key can distribute one owner's links, but one hot link still maps to one shard. | Automatic rebalancing, live resharding or replicas. |

## 11–20 · Proposed experiments after validation

### Distributed communication

| # and proposed slug | Starting state and action | Model and acceptance test | Stop before |
|---|---|---|---|
| 11 · `sync-async` | Send 20 notifications at once. Compare waiting for delivery with acknowledging enqueue. Use one consumer at 5/s. Pause it. | Reuse notification workflow and broker where applicable. Record acceptance time and delivery time per ID. Acknowledgment can precede delivery. Paused workers leave accepted work unfinished. Resume and reconcile IDs. | Worker tuning and retry policy. |
| 12 · `queues-workers` | Produce 100 jobs/s for 10 s. One consumer handles 60/s. Add a second consumer, then stop arrivals. | Reuse `broker.ts`, worker and delivery reporting. Provide room for the burst. Count waiting and in-flight separately. Backlog grows with one worker, shrinks with two and drains after arrivals stop. Measure time until last completion. | Broker internals or exactly-once claims. |
| 13 · `consistency` | Reuse #9 with 3 s lag. After writing version 2, read from a lagging copy immediately or wait for version 2. | Carry the required version for this reader. Compare returned version and wait. The fast read may be stale. Waiting returns version 2 after propagation. With zero lag both agree. | Treating read-your-writes as global strong consistency. |
| 14 · `concurrency` | Two buyers read one available seat. Let the learner step A-read, B-read, A-write, B-write. Toggle conditional writes and replay. | Use explicit operation order and a version guard at commit. Show confirmations and final owner. Two unchecked confirmations can occur even with one final row. A guarded second claim fails. Reverse the order and verify one winner. | Lock managers or transaction isolation surveys. |
| 15 · `idempotency` | Place an order, lose its reply after commit, send it again with and without the same request key. | Track attempts, stored order IDs and returned results. Same key and payload replay one committed result. A different key creates another order. Reject conflicting payload reuse. Use a simulated order store. | Real payment calls or universal delivery guarantees. |

### Reliability and resilience

| # and proposed slug | Starting state and action | Model and acceptance test | Stop before |
|---|---|---|---|
| 16 · `timeouts` | Change a dependency from 100 to 800 ms. Compare 300 and 1,000 ms caller deadlines. | Schedule caller deadline and downstream completion separately. Show occupied slots, late completions and client result. A timed-out caller can still leave running work. Queue timeout alone cannot represent this. | Automatic retries. |
| 17 · `retries` | Send 100 logical orders during a 2 s outage. Compare no retry, immediate retry and seeded staggered backoff. Cap at three attempts per order. | Reuse #15 keys and #16 deadlines. Show attempts per time bucket, successes by original ID and duplicate effects. Verify at most 300 attempts and identical replay. Compare peak load and time to recovery, without promising delayed retry always wins. | Unbounded retry loops. |
| 18 · `circuit-breakers` | Fail the dependency for 6 s. Open after three consecutive failures. Wait 2 s, allow one probe, then repeat or close. | Use the simulated clock and a visible state timeline. Compare calls reaching the dependency with callers rejected locally. A failed probe reopens the breaker, a successful one restores flow. Test both with identical traffic. | Service mesh configuration or hiding rejected calls. |
| 19 · `failover` | Route 800/s to two 1,000/s servers. Lose one, then retry at 1,500/s. Separately stop the primary before a delayed write replicates and promote the copy. | Reuse balancing health and #9 versions. Show replies, errors, queue, recovery interval and last acknowledged versus promoted version. Spare capacity matters. Report a missing acknowledged write only if absent on promotion. | Consensus, automatic reconciliation or real availability promises. |
| 20 · `capacity-planning` | Replay the #3 spike for 30 s. Offer app and database upgrades at illustrative costs of 2 and 3 units. Compare a budget of 3 with 5. | Reuse capacity runs, queue observations and cost comparison patterns. Show offered demand, achieved throughput, utilization per stage, rejections and p95 of successful waits. Compare the same time window after reset. With the #3 defaults neither single upgrade sustains 2,000/s. Both together can. | Real cloud pricing, mandatory grading or a new challenge platform. |

## Shipping a single concept

1. Read the current user scope, AGENTS.md and relevant installed Next.js guide under `node_modules/next/dist/docs/` before coding. Inspect the previous and next routes and existing tests. Check working tree changes. Keep unrelated work intact.
2. Write down the one prediction, fixed variables, adjustable variable, bad choice and observable recovery. Test the adapter directly with a repeatable fixture, including boundary values and reset. Add a regression test for any shared engine change.
3. Wire the smallest complete page. Update the action, adjacent links, labs index and roadmap row in the same change. Keep planned rows unlaunched. If a shipped design differs from this proposal, record the actual behavior and reasoning. Update delivery status and retain the distinction between live and planned topics.
4. From the repository root, run the following checks. Extend the lint paths to every changed source file. For documentation alone, check links, route inventory and roadmap consistency instead.

```sh
node --test src/lib/shortLinks.test.mjs src/simulation/*.test.mjs src/components/learning/conceptLinks.test.mjs
npx eslint src/app/experiments src/components/learning/layerA.ts
npm run build
```

5. Use the running local site or start it with `npm run dev`. Enter from the roadmap. Check the first action without help, try a plausible wrong choice, reverse it, pause, step, reset, repeat and follow both navigation directions. Check desktop and phone width, keyboard focus and overflow. Verify the old lab and persistence paths if shared code changed.
6. Report observed results, limitations, untested paths and the next proposed slice. Separate AI walkthroughs from [real learner sessions](beginner-usability.md). Adapt the [scorecard](beginner-scorecard.csv) to record the learner’s prediction, first unaided action, evidence cited and explanation on a changed example. Do not advance another concept in the same task unless requested.
