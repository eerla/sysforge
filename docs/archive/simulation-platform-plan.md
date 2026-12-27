> **Historical snapshot.** For the current version see [the active document](../simulation-platform-plan.md) and [beta status](../README.md). Earlier instructions, checklists and priorities are preserved for context only.

# SysForge simulation platform · design history and guardrails

## Decision and scope

**Status at freeze.** The shared engine, editor, request replay, storage inspection, resilience tests, workload controls, paired databases, practice budgets and five engineering challenges are implemented. Availability varies by lab. See the [feature guide](../product-guide.md) and [validation gate](../README.md). The numbered phases below describe the original design sequence and historical handoffs. Treat proposed examples as background, not a current build queue.

The learner should be able to predict what will happen, change a system, observe the consequences and explain the result on a different workload. Our first test is whether someone can explain why a second server sometimes makes the database queue grow faster.

The active URL Shortener uses the shared playground. The earlier guided story, TrafficBench and shortLinks calculations belong to the archived implementation. Their estimated warm-cache and aggregate queue behavior cannot be used as numerical oracles for the shared simulation.

## Guardrails for every phase

| Rule | Evidence required before merging |
| --- | --- |
| Teach one observable trade-off per feature | Name the learner decision, expected observation and counterexample in a test or scenario. |
| Keep the engine independent | No React, DOM, timers, external services, challenge names or price tables in the simulation core. Advance simulated time explicitly. |
| Use one implementation per component type | A type owns defaults, configuration fields, connection capabilities, behavior and metrics. Instances own configuration, queues, health and data. Views refer to instance IDs. |
| Make the graph authoritative | Only real edges carry work. Reject impossible edge types. Allow disconnected designs to run and report the failed request. Never silently route around a missing dependency. |
| Explain every number | Separate configured assumptions from measured outcomes. Derive hits from keys, latency from timestamps and throughput from completed operations. Label model units and observation windows. |
| Prefer small models | Start with deterministic service budgets, bounded FIFO queues and fixed delays. No cloud APIs, protocol emulation, Kubernetes, distributed consensus or vendor-specific benchmarking. |
| Reuse before expansion | Add a component only when an approved lesson cannot be expressed with existing behaviors. A test fixture is sufficient to prove reuse. No full second product during Phase 1. |
| Protect existing learners | Keep existing routes, UI, progress and stack intact. Do not switch the default experience until the replacement passes its migration gate. |
| Make scope changes visible | For any exception record the learning gap, smallest alternative, new test and affected phase here before taking it on. Stop at the current phase gate. |

## Architecture and ownership

| Layer | Responsibilities | Boundary |
| --- | --- | --- |
| Infrastructure registry | Traffic source, load balancer, app server, cache, database. Each declares allowed targets, tunable settings and local operations. | No screen coordinates or domain-specific workflows. |
| Simulation core | Validated directed graph, virtual clock, arrivals, scheduling, per-instance capacity, queues, delays, failures, counters and snapshots. | Accept a challenge by value. Never branch on challenge ID. |
| Challenge definitions | Starting graph, allowed components, request mix and keys, workflows, initial data, learning goals and evaluation thresholds. | Use data for settings and small typed functions for decisions. Avoid a workflow language. |
| Presentation | Palette, editable canvas, inspector, representative packets, hints and charts. | Consume metrics from the engine. Do not calculate simulated results in React. |

### Measurement contract

Use milliseconds of simulated time and requests per simulated second. Define arrivals, successes, failures and unfinished requests separately. At every observation, arrivals equal successes plus failures plus pending work. Never erase backlog to make a change look effective. Report successful throughput over elapsed simulated time and nearest-rank p95 over completed successes. No samples means no percentile. Report failure reasons and pending work alongside latency so slow requests cannot disappear from the assessment. For timed goals, stop arrivals at the deadline and explicitly define how unfinished work counts.

The first model may quantize time. A scheduling interval is not a network measurement. A node has a service-start budget and a separate delay before its result arrives. Cache storage is finite with expiry and eviction. Database reads and writes share a budget. Resource usage refers to the modeled budget, not host CPU. Document omissions before interpreting results.

## Phase 1 — Reusable foundation

**Deliverable** A headless TypeScript engine and automated tests alongside the old lab.

1. Preserve the existing two regression tests. Add a separate simulation directory and use the existing Node test runner.
2. Define instance IDs, typed directed edges, configuration defaults, legal connections and runtime state. Validate duplicate IDs, unknown endpoints and invalid settings.
3. Implement deterministic traffic generation and routing. Support direct app traffic and explicit load balancing over healthy targets. Unattached servers stay idle.
4. Implement per-node capacity, queue limits, service delay, health changes, cache lookup and fill, and key-value reads and writes. Track work at each stage and terminal outcomes.
5. Register a minimal URL Shortener workload. Exercise writes and redirects with repeated and distinct keys. Keep full URL product behavior for Phase 3.
6. Prove reuse immediately with a test-only second workload using different request names and workflow decisions. Run it against the same exported engine and handlers.
7. Check conservation, saturation, recovery, invalid wiring, independent state, cache behavior and deterministic replay. Run focused lint and TypeScript checks.

**Exit gate** Both workloads run without browser dependencies or engine edits. Component metrics explain the bottleneck. The existing lab and tests remain unchanged. No new canvas, additional infrastructure types or route migration.

## Phase 2 — Shared architecture playground

- Offer a blank canvas and a working starter graph. Use the installed React Flow library with the existing dark visual language.
- Build a palette from the registry. Support drag, keyboard or tap placement, compatible ports, instance inspection, removal and reset.
- Render load, health, queue growth and cache results from snapshots. Sample animation independently of simulation speed. Respect reduced motion.
- Define edit semantics before enabling live rewiring. Retain existing queues for surviving nodes. Explicitly fail or drain work on deleted nodes. Keep pause, resume and replay.
- Start behind a separate preview entry. Preserve the current experience as a fallback.

**Exit gate** Build a working architecture from scratch. Add an unwired app and observe no improvement. Wire it through a balancer, watch the bottleneck move, then drain the queue. Test keyboard access, small screens and invalid edges. Replay a saved graph and workload deterministically.

## Phase 3 — Complete URL Shortener

- Create a short code, persist a destination, return success only after the write and redirect through the learner's actual graph. Handle missing keys and collisions.
- Start with app-generated IDs. Introduce a separate generator only if an ID allocation lesson requires it. Add read-heavy viral, mixed-write and one-use workloads.
- Connect the guided story to real graph changes. Exercise cold cache, stale destinations, invalidation and concurrent misses. Keep actual choices open and offer hints after observations.
- Compare an inexpensive simple deployment with scaled alternatives. Avoid giving credit solely for adding components.

**Exit gate** Create and follow the same link, change its destination and demonstrate stale and corrected results. The learner can explain why caching helps only certain workloads. Verify both routes, saved progress and the fallback before changing defaults.

## Phase 4 — Resilience and constraints

Add one incident at a time. Begin with a server outage, cache restart and database slowdown. Introduce detection delays, deadlines, retries or cost budgets only when a lesson requires them. Show failed and delayed requests alongside healthy throughput. Keep costs illustrative and assumptions inspectable.

**Exit gate** A repeatable run shows the fault, its user-visible consequence, recovery and the cost of mitigation. Multiple architectures can pass. A failing design receives evidence explaining the failure.

### Phase 4 experiment contract

Open **Resilience test** in the playground. Pause live load and choose one target. The test uses a fresh copy of the graph with the selected workload, all components online, empty queues, cold caches and the current sample and learner-authored database rows. Excluding generated rows lets traffic restart at sequence zero. Tests leave live state alone. The previous completed report remains available for comparison. Hold the workload, traffic and target fixed while changing one design choice.

- Baseline runs from 0 to 10 seconds. At 10 seconds an app goes offline, a cache goes offline and loses its contents, or a database drops to one fifth capacity rounded down. Restore the target at 15 seconds and continue until 30 seconds. Keep queued database work. The existing health and dependency rules apply.
- Each one-second bucket counts completions, including failures of earlier arrivals. Slow successes exceed the challenge latency goal. Pending work and queue depth are end-of-window gauges. A target with no baseline arrivals cannot earn a pass. Grade all arrivals at 30 seconds, including pending work in the denominator. No drain or retries.
- Compare provisioned units per run. Each non-generator node costs the larger of one unit and its capacity divided by registry default capacity. Include idle and failed nodes. This teaching estimate omits memory, storage and real prices.
- Try Starter with a database slowdown. Compare adding a connected cache against increasing database capacity to 3,000/s. Repeat under Mixed writes. For a server outage, compare an idle spare with a balancer routing to two apps sharing the database.

Run `node --test src/lib/shortLinks.test.mjs src/simulation/engine.test.mjs src/simulation/incidents.test.mjs` for regression coverage.

## Phase 5 — Reuse validation and learner testing

Run the second fixture through the shared canvas. Only then consider a notification challenge with delivery-specific workflows. Add queue and worker types when that challenge needs asynchronous delivery. No challenge-specific branches in the engine, component handlers or canvas.

Observe beginners attempting an unfamiliar workload without hints. Ask them to identify the bottleneck, predict the next change and justify a simpler alternative. Record incorrect predictions and revise the lesson before expanding the catalog.

**Exit gate** The second challenge reuses the same canvas and engine. Learners can transfer an explanation to an unfamiliar workload. Record what required new infrastructure and why.

### Phase 5 reuse evidence

The original intake fixture powers Simple intake in `/playground/notifications`. Its old URL redirects to the unified challenge. It uses the existing traffic generator, round-robin balancer, application server and database. A publish completes after one inbox write. Scenarios 2–5 use queues and workers for asynchronous delivery. No external messages are sent.

Both routes mount Playground and share the graph editor, engine, registry, storage inspector, failure controls and challenge-specific layout keys. The intake page supplies a message form, starter coordinates, record label and experiments. Generated message IDs include the source so separate traffic generators cannot overwrite one another. The URL-specific link console and its 30-second resilience tests remain on the URL route. Experiment notes live in local browser storage per challenge and exercise, independently of saved graphs. They are not submitted or graded.

### Beginner trial protocol — observation pending

1. Ask a learner to try the URL shortener server outage experiment. Ask them to explain what the balancer can change. Avoid demonstrating the answer.
2. Open Simple intake in the Notification System with the guide closed. Ask the learner to load Starter, set events to 200/s and predict which component will limit successful publishes. Record the prediction before starting traffic.
3. Ask them to run, inspect the graph, change one thing and repeat from Reset run. Ask which measurement changed and whether a simpler design could handle the same load. Ask what happens if a server fails.
4. Record the initial prediction, evidence cited, attempted change, outcome, simpler alternative, failure trade-off and any hints requested. Mark unaided and assisted attempts separately. Offer the guide after the unaided attempt. Avoid collecting names or message contents.
5. Check whether the learner can explain uneven spare capacity despite equal traffic distribution. Compare their explanation with the transfer exercise. Document incorrect predictions and revise confusing prompts before expanding the catalog.

Engine tests and browser checks establish technical reuse only. No participant observations or learning outcomes have been recorded yet.

## Playground expansion TODO

The [challenge backlog](../playground-todo.md) tracks the 20 proposed systems, the first ten builds in reuse order and the notification delivery experiments. Plan **three or four progressively harder scenarios per challenge**. Keep smaller experiments available inside each scenario. The experiment guide helps learners predict and interpret results. The resilience test measures timed incidents where relevant.

- [ ] Complete the Phase 5 beginner trial and revise confusing prompts before catalog expansion.
- [ ] Group existing URL Shortener experiments into the proposed progression without removing free exploration.
- [x] Combine the intake fixture and four delivery scenarios in the [Notification System](../../src/app/playground/notifications/page.tsx).

## Decisions intentionally deferred

- Exact canvas layout, persistence schema and migration strategy until Phase 2.
- Redirect policy, analytics guarantees and collision strategy until Phase 3.
- Numeric success targets, fault schedules and pricing until the corresponding workload is validated.
- Additional components, backend infrastructure and large-scale optimization until a reproducible lesson or performance test demonstrates the need.

## Phase 1 evidence and handoff

Run from the repository root using Node 24. The TypeScript engine runs directly under Node's type stripping. No new packages are required.

~~~powershell
node --test src/lib/shortLinks.test.mjs src/simulation/engine.test.mjs
node_modules/.bin/tsc.cmd --noEmit
node_modules/.bin/eslint.cmd src/simulation
~~~

The entry point is createSimulation(challenge, components). Call advance(milliseconds) to generate and process work, advance(milliseconds, false) to drain, snapshot() to inspect and setOnline(id, boolean) to inject an outage or restore a node. A fresh engine starts a fresh run. Supply a graph at construction. Topology edits during a run are deferred to Phase 2.

The regression scenario sends 2,500 requests/s for 30 seconds. Every twentieth request writes a unique key. All other requests read one popular destination. The cache starts empty. Each app can start 1,500 operations/s. The database starts 1,000/s. Both designs use an explicit balancer. The test counts pending requests against the success target at the deadline.

| Design | Successful | Failed | Pending | Successful p95 | Database operations received |
| --- | ---: | ---: | ---: | ---: | ---: |
| One app | 29,984 | 36,997 | 8,019 | 7,017 ms | 44,994 |
| Two apps | 29,984 | 39,994 | 5,022 | 5,017 ms | 74,990 |
| Two apps with shared cache | 74,985 | 0 | 15 | 17 ms | 3,780 |

The extra server moves waiting work downstream without increasing successful throughput. Fewer pending requests in this case means more rejections. The cache helps because nearly every redirect repeats the same key. Do not extrapolate these numbers to a real deployment.

### Model limits to preserve in the UI

- Deterministic 1 ms scheduling, pipelined service and bounded FIFO queues. Full queues reject new work. No network jitter, timeout or automatic retry.
- One ingress per source. A balancer rotates over online apps with immediate health information. Each app can address one cache and one database. Different apps can share or isolate those dependencies.
- Cache TTL begins at fill. Reads refresh LRU order. Cache outages clear data. Database outages retain data. A configured dependency that is offline fails the operation. No implicit fallback.
- The generator uses a deterministic mix. The URL fixture allocates predictable unique keys. It does not implement a public shortening service.
- The test-only notification intake fixture writes a message to storage and acknowledges acceptance. It demonstrates reuse of the engine and handlers. Delivery semantics, workers and the shared UI remain outside this gate.
