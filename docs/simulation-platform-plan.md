# Simulation architecture · Current implementation

[Product design](sysforge_master_blueprint.md) · [User-facing features](product-guide.md) · [Original phase plan](archive/simulation-platform-plan.md)

## How a run works

1. A playground page chooses a scenario definition, available components, starting graph and workload. A course supplies mission goals and checks. The internal Challenge type also describes ordinary practice scenarios. The learner-facing Challenge mode has separate fixed scoring.
2. [Playground](../src/components/simulator/Playground.tsx) owns the editable graph, selection, controls and workspace restoration. Learners can add several instances of the same kind. Each has its own ID, settings, connections and runtime state.
3. [createSimulation](../src/simulation/engine.ts) builds the graph with a registry. Work advances in simulated time. A manual send produces a trace. Advancing the clock also processes queued and in-flight work. Edits can retain state, while replacing the layout starts a new run.
4. Component behavior, connected destinations, workload and scenario rules determine outcomes. A disconnected dependency, full queue or offline node can fail a request. Taking a cache offline clears its entries. Queue admission and a worker's final delivery are distinct events.
5. Snapshots and traces feed the canvas, inspector, metrics and lesson checks. Use counter differences over a measurement interval. Queue depth is a point-in-time gauge. Check incomplete and failed work alongside successful latency.

## Implementation boundaries

| Responsibility | Source and scope |
| --- | --- |
| Infrastructure | [Types](../src/simulation/types.ts), [component definitions](../src/simulation/components.ts) and [guides](../src/simulation/guides.ts). Ten reusable kinds cover traffic, balancing, apps, cache, database, objects, rate limiting, queues, workers and scheduling. Scenarios select a subset. |
| Runtime | [Engine](../src/simulation/engine.ts), [broker](../src/simulation/broker.ts), [database groups](../src/simulation/databaseGroups.ts) and [quota reporting](../src/simulation/quota.ts). Shared capabilities include bounded queues, worker attempts, paired databases and per-client limits. |
| Scenario rules | [Scenario definitions](../src/simulation/challenges.ts), [Pastebin](../src/simulation/pastebin.ts) and [crawler](../src/simulation/crawler.ts). Inspect the relevant page and course as well. The exported scenarios map alone is not a complete catalog of routes. Notification intake remains the first mission of one lab. |
| Traffic | [Workloads](../src/simulation/workload.ts) support steady, recurring spike and stepped growth patterns with a read share and hot key through an adapter. URL Shortener exposes custom controls. Scheduled tests provide their own arrivals and deadlines. A general geographic or request-complexity editor is outside this build. |
| Teaching | [Course contract](../src/components/learning/course.ts), [diagnosis](../src/components/learning/diagnosis.ts), [learning controls](../src/components/learning/LearningBar.tsx) and [concept links](../src/components/learning/conceptLinks.ts). Standalone experiments can use focused models for individual algorithms. |
| Presentation | [Workspace dock](../src/components/simulator/WorkspaceDock.tsx) and [request replay](../src/components/simulator/RequestReplay.tsx). Replaying recorded steps should never issue the original operation again. Individual labs supply their own request or monitoring panels. |
| Evaluation | [Planning](../src/simulation/planning.ts), [costs](../src/simulation/costs.ts), [resilience](../src/simulation/incidents.ts), [engineering tests](../src/simulation/engineering.ts) and [viral URL test](../src/simulation/viral.ts). Compare and Challenge run isolated evaluations. See [test criteria](product-guide.md#challenge) for the five distinct workloads. |

## Persistence and recovery

[History](../src/components/learning/history.ts) records earned progress. [Resume helpers](../src/components/learning/resume.ts) resolve mode, mission and local draft keys. Explicit mission links select that mission. A saved layout captures wiring and applied settings. Live records, queues and run results start fresh on reload. Manual Save is separate from autosave. URL Shortener shares a design across modes. Other beginner labs keep a separate Challenge layout. Keep IDs and keys compatible when revising navigation.

## Engineering guardrails

Prefer scenario rules and an existing component policy for a new lesson. Add shared infrastructure only for genuinely reusable state, wiring or behavior. Keep challenge-specific scoring outside the runtime. Preserve deterministic inputs, test failure and recovery, and check that unrelated scenarios still work. Explain the model's limits. Costs are illustrative and the simulator does not provision infrastructure.

Use the [repository checks](../README.md) and [experiment guide](layer-a-build-guide.md) when implementation work resumes. The active milestone is [human validation](README.md).
