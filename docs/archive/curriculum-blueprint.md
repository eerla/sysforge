> **Historical snapshot.** For the current version see [the active document](../curriculum-blueprint.md) and [beta status](../README.md). Earlier instructions, checklists and priorities are preserved for context only.

# SysForge curriculum · historical six-level proposal

**Archived planning reference.** The six-level page has been retired. The [navigation guide](../navigation.md) records bookmark destinations. The [current release](../README.md) has one concept roadmap plus Labs for missions and progress. Future tense, counts and decisions below describe the proposal at the time of the audit.

**Start small.** Build the first working short link before teaching the learner how to scale it. Then revisit the same system under load. The seven guided playgrounds are practice environments that span the curriculum. A learner should be able to follow concepts in order or start with a familiar project and work backwards.

[Topic audit · 231 rows](../curriculum-audit.csv) · [Source catalog](../../src/content/catalog.ts) · [Existing mission backlog](../playground-todo.md) · [Beginner test plan](../beginner-usability.md)

## The route in one view

| Level | Learner question | Recommended sequence | Evidence to move on |
|---|---|---|---|
| 0 · How systems work | Where does a request go? | 0A → 0B → 0C | Draw a request and response, locate durable state and distinguish rate from time. |
| 1 · Build a backend | Where is my data? | 1A → 1B → 1C → 1D | Reopen the same ID, explain references and protect a write and a private read. |
| 2 · Handle growth | What fails first? | 2A → 2B → 2C → 2D | Diagnose a bottleneck, test cache freshness and enforce one shared budget. |
| 3 · Work asynchronously | Did it actually finish? | 3A → 3B → 3C | Reconcile accepted, completed and failed work. Show safe retries and no duplicate fetches. |
| 4 · Distribute state | What happens when machines disagree? | 4A → 4B → 4C → 4D | Explain a stale read, remap keys, recover chat delivery and defend a feed strategy. |
| 5 · Run in production | Can I defend this design under failure? | 5A → 5B → 5C → 5D | Set a target, simulate failure, measure recovery and defend one capstone against an alternative. |

The sequence above is a reading order. The arrows below show **direct dependencies**. A learner can branch early. For example, the queue experiment needs a grasp of throughput but does not require finishing Rate Limiter. No hard locks.

```mermaid
flowchart TD
 A["0A Request path"] --> B["0B State"]
 A --> C["0C Measurements"]
 B --> D["1A Store a link"]
 D & C --> E["1B Objects"]
 D --> F["1C Atomic writes"]
 D --> G["1D Access"]
 D & C --> H["2A Capacity"]
 H --> I["2B Cache"]
 H --> J["2C Scale"]
 J & F --> K["2D Limits"]
 H --> L["3A Queues"]
 L & F --> M["3B Retries"]
 M --> N["3C Scheduling"]
 J & M --> O["4A Replicas"]
 O & I --> P["4B Sharding"]
 O --> Q["4C Chat"]
 P & L --> R["4D Feed"]
 H & J & M --> S["5A SLOs"]
 S --> T["5B Resilience"]
 T & O --> U["5C Recovery"]
 U & R & G --> V["5D Capstone"]
```

## What the audit changed

- The [14 tracks](../../src/content/catalog.ts) contain **231 entries, 230 distinct titles**. The only exact repeat is Schema Evolution & Schema Registry under Messaging and Data Engineering. Use track plus slug as the source identity. Audit numbers are snapshot references.
- **14 entries link to six standalone labs. 217 are marked planned.** Those are catalog labels. Several planned concepts already appear in guided missions. A link alone does not demonstrate full coverage.
- **22 core modules** group 85 source entries, **19 optional depth modules** group 94, and **9 specialist modules** group 52. Each module is a learning outcome that may need several short lessons. Only the core is recommended for the general path. Leave infrastructure tooling, advanced data engineering, AI and staff leadership elective.
- **18 overlapping entries** lose separate lesson slots. Preserve their useful distinctions as examples, comparisons or checks in the receiving lesson. The audit gives each original row one home and, for each merge, its receiving row and reason. Other rows are grouped by outcome without claiming identical meaning. Keep vendor comparisons and named algorithms as optional reading where the experiment does not depend on them.
- Fill gaps in the original inventory explicitly. Examples include basic HTTP status codes, durable state, key generation, collision handling, per-host scheduling, retry ownership and feed fan-out. Modules 3C and 4D are practice syntheses with no dedicated source row.
- Preserve distinct problems even when the vocabulary overlaps. A queue retry is a per-job decision in 3B. A retry storm is a system-wide failure in 5B. Online sharding in 4B and analytical partition pruning in 5K optimize different access patterns. Approximate cardinality estimation cannot enforce exact deduplication.

### Where the 14 tracks went

Read across to find a topic’s new level. Counts include merged entries so each row reconciles to the old catalog. The last column is a subset of the total.

| Source track | L0 | L1 | L2 | L3 | L4 | L5 | Total | Merged |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| fundamentals | 1 | 1 | 9 | – | 3 | 1 | 15 | 0 |
| networking | 7 | – | 5 | 1 | 1 | 1 | 15 | 0 |
| databases | – | 11 | – | 1 | 7 | 3 | 22 | 0 |
| distributed-systems | – | – | – | 2 | 16 | 1 | 19 | 2 |
| caching | – | – | 13 | – | 1 | – | 14 | 2 |
| messaging | – | – | – | 19 | – | – | 19 | 2 |
| microservices | – | – | 2 | 2 | 2 | 12 | 18 | 3 |
| reliability | – | – | 2 | – | – | 15 | 17 | 3 |
| security | – | 2 | 1 | – | – | 11 | 14 | 1 |
| infrastructure | 1 | – | – | – | – | 13 | 14 | 0 |
| observability | 1 | – | 3 | – | – | 9 | 13 | 1 |
| data-engineering | – | – | – | 1 | – | 14 | 15 | 1 |
| ai-systems | – | – | – | – | – | 18 | 18 | 0 |
| staff-leadership | 1 | – | – | – | – | 17 | 18 | 3 |

**Reading the audit.** Filter the CSV by Module ID for the original terms to cover, or by Decision = Merge for the 18 proposed consolidations. “Teach with” identifies the receiving source row. The rationale describes the specific distinction or the shared module exercise. Retaining 213 source entries preserves coverage within the 50 modules. Core modules introduce only the ideas needed for the exercise. For example, 0A needs an explanation of HTTPS, while handshake mechanics can wait until 5H.

## Module specifications

**Introduces** is the first teaching responsibility within the module. **Explores** is the comparison or failure to investigate. The last column describes the target exercise. Use a paper trace or worked example until the capability exists. See the inventory below for what runs today. Each ID has one home. Reuse it wherever another project needs that skill.

### Level 0 · How systems work

| Module | Prerequisites | Introduces | Explores | Practice and proof |
|---|---|---|---|---|
| **0A · Trace a request** (Core) | — | Client, server, domain, IP, DNS, HTTPS, HTTP methods and status codes | How a name becomes a request and a response | Trace an open from browser to app. Distinguish a name lookup failure from an HTTP 404. |
| **0B · Where state lives** (Core) | 0A | API contract, create vs read, keys, durable records, stateless app | Why a second request can find a previous write | URL Shortener · Wire a service. Remove the storage path and predict what will fail. |
| **0C · Read the gauges** (Core) | 0A | Requests per second, latency, successful throughput, outstanding work, traces | Slow vs busy, units and observation windows | Use the traffic preview. Explain why 1,200 arrivals and 1,000 completions add 200 outstanding in one second. |
| **0D · Transport choices** (Depth) | 0A | TCP, UDP, HTTP versions, connection lifetimes | Reuse, keep-alive and pooled capacity | Sketch two visits with and without connection reuse. Identify which setup cost disappears. |
| **0E · Choose an API** (Depth) | 0B | REST, GraphQL, gRPC, compatibility | Contract shape, client coupling, versioning | Change the redirect API without breaking an older client. |

### Level 1 · Build a backend

| Module | Prerequisites | Introduces | Explores | Practice and proof |
|---|---|---|---|---|
| **1A · Store and find a link** (Core) | 0B | CRUD, unique IDs, collision handling, indexes, relational and key-value models | Why a lookup key differs from a destination. Base62 encodes an ID but does not ensure uniqueness. | URL Shortener · Create and open. Show 201, the stored key and a 302 to the same destination. |
| **1B · Separate metadata and bytes** (Core) | 1A, 0C | Storage budgets, object vs file vs block, references | Space limits, broken references, two-store dependencies | Pastebin · Storage budgets and Metadata and objects. Distinguish a full store from a missing route. Reopen the same 50 MiB paste. |
| **1C · Protect a write** (Core) | 1A | Transactions, atomic changes, isolation, uniqueness | Concurrent writers, optimistic vs pessimistic concurrency, ACID and BASE terminology | Race two custom aliases on paper. Specify how one winner is chosen and what the loser sees. |
| **1D · Who can read this record?** (Core) | 1A | Authentication, authorization, ownership and tenant boundaries | Why knowing an ID does not grant access | Design a private paste. Check owner, stranger and anonymous reads with a decision table. |
| **1E · Shape a query** (Depth) | 1A | Normalization, denormalization, B+ trees, query plans | Read cost vs write amplification and extra space | Choose an index for listing links by owner and date. Name the added write cost. |
| **1F · Storage internals** (Depth) | 1C, 1E | WAL, MVCC, LSM trees, compaction | Crash recovery and read visibility | Trace a crash before a flush. Identify what survives and what a concurrent reader sees. |

### Level 2 · Handle growth

| Module | Prerequisites | Introduces | Explores | Practice and proof |
|---|---|---|---|---|
| **2A · Find the limit** (Core) | 0C, 1A | Peak demand, capacity, utilization, backlog, latency percentiles | Estimate traffic, locate saturation and compare equal workloads | URL Shortener · Find the limit. Hold 1,200/s constant, raise database capacity from 1,000 to 1,500/s and verify recovery. |
| **2B · Read through a cache** (Core) | 2A | Cache-aside, hit, miss, fill, eviction, TTL | Expiry vs invalidation, stale reads, shared deadlines | URL Shortener · Reuse a read and Change venue. Pastebin · Shared deadlines after 1B. Prove an expired value cannot return. |
| **2C · Scale the serving tier** (Core) | 2A | Vertical vs horizontal scaling, load balancing, health checks, redundancy | Single points of failure, fault tolerance, availability vs reliability | URL Shortener · Share traffic and Lose a server. Show where requests move and which shared dependency still limits capacity. |
| **2D · Share a request budget** (Core) | 2C, 1C | Fixed and sliding windows, token buckets, bursts, shared atomic counters | Boundary spikes, abuse controls, intentional 429s vs errors | Rate Limiter · Clock boundaries, Token refill, Sliding windows, Atomic counters. Keep both apps active and cap Alice at 10/s. |
| **2E · Choose a cache policy** (Depth) | 2B | Read-through, write-through, write-back, negative caching, warming | When invalid lookups or simultaneous expirations flood the store. Compare Redis and Memcached by requirements. | Predict the effect of jitter and request coalescing on a hot key expiring under load. |
| **2F · Serve at the edge** (Depth) | 2B | CDNs, multi-level caches, origin and edge | Locality, invalidation reach and cold starts | Trace a hot video segment from two regions. Count origin reads before and after a purge. |
| **2G · Protect the front door** (Depth) | 2D, 1D | Reverse proxy, API gateway, routing, per-client backends | Where authentication, throttling and routing belong | API Gateway prototype brief. Trace a noisy tenant and isolate an unavailable backend. |
| **2H · Validate an estimate** (Depth) | 2A | Little’s law, serial fractions, profiling, forecasts | Steady-state assumptions, Amdahl’s limit and resource bottlenecks | Compare predicted concurrency with observed in-flight work. Explain why a growing queue breaks a steady-state estimate. |

### Level 3 · Work asynchronously

| Module | Prerequisites | Introduces | Explores | Practice and proof |
|---|---|---|---|---|
| **3A · Separate acceptance from delivery** (Core) | 2A | Synchronous vs asynchronous work, queue, broker, worker, acknowledgement | Queues vs streams, buffer depth, backpressure and consumer throughput | Notifications · Acceptance, Queue lifecycle, Buffering and Consumer capacity. Show 12,000 delivered by 14 s with workers at quarter speed. |
| **3B · Retry safely** (Core) | 3A, 1C | Partial failure, timeouts, retry budgets, backoff, jitter, dead letters, idempotency keys | Delivery guarantees vs exactly-once effects, duplicate events and lost acknowledgements | Notifications · Retries and idempotency. Distinguish a transient failure, lost reply and poison message. Count effects separately from attempts. |
| **3C · Schedule work once** (Core) | 3B | Link discovery, per-host pacing, URL claims, deduplication and retry ownership | Claimed vs fetched vs successfully processed | Web Crawler · Link discovery, Host scheduling, Deduplication and Retry ownership. Fetch six distinct pages without repeats or spacing violations, then retry a failed fetch. |
| **3D · Publish changes reliably** (Depth) | 3B | Pub/sub, transactional outbox, CDC, webhooks | Eventual visibility, duplicate deliveries and producer crashes | Crash after committing an order and before sending the event. Explain how the outbox recovers it. |
| **3E · Replay an event log** (Depth) | 3D | Partitioned logs, consumer groups, offsets, ordering, replay | Rebalancing, batching, compression and schema compatibility | Design a Kafka-style stream. Reassign one partition and replay an old event with a new reader. |
| **3F · Build a read model** (Depth) | 3D | Event sourcing, CQRS, projections | Replay vs serving reads directly | Rebuild an inbox projection. Demonstrate when a read can lag a successful write. |

### Level 4 · Distribute state

| Module | Prerequisites | Introduces | Explores | Practice and proof |
|---|---|---|---|---|
| **4A · Read from replicas** (Core) | 2C, 3B | Replication, replica lag, consistency models, network partitions | CAP during a partition, read-your-writes, stale reads and failure assumptions | Write a message and immediately read from a lagging replica. Choose when to wait, fail or serve older data. |
| **4B · Divide the data** (Core) | 4A, 2B | Sharding, partition keys, consistent hashing, hot keys | How membership changes move data in a distributed cache | Consistent Hashing standalone. Compare remapping against modulo after adding a shard. Explain why a single hot key can remain hot. |
| **4C · Deliver a conversation** (Core) | 4A | Offline inbox, reconnection, client acknowledgements, push vs polling | Long polling, SSE and WebSockets as design choices. Revisit safe retries across a disconnect. | Chat Application · Simple chat, Offline messages, Chat outage and Idempotent sends. Verify one visible message after a retry. Sketch the transport separately. |
| **4D · Build a feed** (Core) | 4B, 3A | Fan-out on read vs write, precomputation, hot feeds | Queue cost, cache freshness and skewed follower counts | News Feed · Assemble on read, Fan out on write, Cache hot feeds and Absorb a celebrity post. Defend a hybrid strategy using work per post. |
| **4E · Resolve competing writes** (Depth) | 4A, 1C | Logical and vector clocks, causality, conflict resolution, CRDTs | PACELC, linearizability vs serializability and concurrent versions | File Storage prototype brief. Resume a chunk upload, edit offline on two devices and preserve both conflicting versions. |
| **4F · Coordinate a leader** (Depth) | 4A | Quorums, failure detection, election, consensus, leases, fencing | Split brain, Raft and Paxos roles, coordination stores. Quorum overlap alone cannot guarantee linearizability. | Distributed Job Scheduler. Pause a lease holder, elect a successor and reject a stale write. Distinguish heartbeats from proof of failure. |
| **4G · Coordinate business actions** (Depth) | 3D, 4A | Service-owned data, atomic commit, sagas, compensations | 2PC vs recovery workflows, orchestration vs choreography | E-commerce. Interrupt checkout after reservation. Release stock or finish payment without double charging. |

### Level 5 · Run in production

| Module | Prerequisites | Introduces | Explores | Practice and proof |
|---|---|---|---|---|
| **5A · Measure user impact** (Core) | 2A, 2C, 3B | SLIs, SLOs, error budgets, RED and USE metrics | Trace context, alert routing, burn rate and alert fatigue | Define a delivery SLO. Make accepted-but-undelivered work visible and choose a page threshold. |
| **5B · Keep a service usable** (Core) | 5A | Circuit breakers, bulkheads, load shedding, graceful degradation | Adaptive concurrency, brownouts, retry storms, load tests and fault injection | Inject a slow dependency. Compare completion and failure counts under identical demand. Protect the critical path. |
| **5C · Recover and operate** (Core) | 5B, 4A | Backup and restore, RPO, RTO, incident triage, runbooks | Failure domains, multi-zone recovery, root causes, postmortems and readiness reviews | Rehearse a regional outage on paper. Measure time to restore and lost writes separately. Write a runbook and one prevention action. |
| **5D · Defend a design** (Core) | 4D, 5C, 1D | Architecture decisions, cost per operation, risk, blast radius, simplicity | Cost vs performance vs reliability, alternative designs, maintainability and rollback | Choose a production capstone below. Compare two designs, identify one unacceptable failure and defend the cheaper safe option. |
| **5E · Route across regions** (Depth) | 5C, 4B | Active-passive vs active-active, global routing, multi-region failover | Data residency, write ownership and failback | Global CDN or multi-region ledger. Lose a region and show which operations can continue without violating placement rules. |
| **5F · Change a live system** (Depth) | 3D, 5B, 0E | Expand-contract migrations, shadow reads, dual writes, traffic draining | Strangler migration, rolling, canary and blue-green releases, feature flags and rollback | Zero-downtime sharding. Backfill while serving traffic, compare results, cut over and rehearse reversal. |
| **5G · Define service boundaries** (Depth) | 3A, 1D | Modular monoliths, microservices, bounded contexts, dependency direction | Adapters, anti-corruption layers, extensibility, discovery and service ownership | Split order intake from fulfillment. Show why one proposed split should stay in process. |
| **5H · Protect identities and data** (Depth) | 1D, 0A | Sessions, JWTs, OAuth, OIDC, access policies, service identity | Zero trust, mTLS, encryption, secret storage and key rotation | Draw trust boundaries for a private file. Verify that revoking access prevents subsequent downloads. |
| **5I · Isolate tenants** (Depth) | 5H, 2D | Resource quotas, input validation, API defenses and perimeter filtering | Noisy neighbors, bounded resource use and tenant-specific controls | Specify authorization, request validation and overload tests for a shared gateway. Keep healthy tenants within their budgets. |
| **5J · Cloud operations** (Specialist) | 5B, 5G | VMs, containers, serverless, orchestration, Kubernetes, infrastructure as code | Immutable releases, autoscaling delays, service mesh and OpenTelemetry | Compare manual scaling and autoscaling during a short burst. Identify where telemetry is collected. |
| **5K · Data platforms** (Specialist) | 3E | Batch vs stream, ETL vs ELT, lake, warehouse and lakehouse | Lambda vs Kappa, tiering, compression, partition pruning, skew, shuffles and joins | Design analytics for video views. Compare storage and shuffle work for two partition choices. |
| **5L · Stream correctness** (Specialist) | 3E | Event vs processing time, watermarks, windows, late updates | Checkpoints, distributed snapshots, incremental processing, exact deduplication vs approximate distinct counts | Watermarks standalone. Move the watermark and explain dropped vs revised results. HyperLogLog estimates cardinality and cannot suppress duplicate jobs. |
| **5M · Trust a dataset** (Specialist) | 5K | Data contracts, validation, lineage | Reuse schema compatibility to trace downstream impact | Change an event field. Identify consumers to alert and quarantine invalid records. |
| **5N · Search and retrieval** (Specialist) | 1E, 2B | Embeddings, similarity, vector indexing, quantization | Index choice, memory vs recall and managed vs self-hosted stores | Search Autocomplete prototype brief. Establish a lexical prefix baseline before comparing semantic retrieval on ambiguous inputs. |
| **5O · Ground an answer** (Specialist) | 5N, 1D, 3D | Chunking, hybrid retrieval, rank fusion, reranking, tenant filters | Freshness, delete propagation, evaluation, RAG vs tuning and long context | RAG standalone. Compare relevance and latency, then check isolation under two tenants and a revoked document. |
| **5P · Serve a model** (Specialist) | 2B, 5A | Token budgets, time to first token, time per output token, KV memory | Batching, routing, fallbacks, semantic vs prompt caching | LLM Serving standalone. Keep a latency target while changing batch size. Explain memory and cost effects. |
| **5Q · Operate an agent** (Specialist) | 5O, 5P | Tool use, agent state, memory and guardrails | Sensitive data handling, untrusted input and least privilege | AI agent orchestrator. Require authorization before a tool action and bound retries when the tool fails. |
| **5R · Lead architecture change** (Specialist) | 5D, 5G | RFCs, ownership, build vs buy, governance and platform standards | Team boundaries, technical debt, evolutionary checks, tenant economics and long-term forecasts | Write a migration RFC with owners, adoption criteria, cost forecast and a reason to stop. |

## Practice inventory and consolidation decisions

These are the seven guided courses and all 31 mission IDs in their current order. Preserve their completion keys. Keep a single project page per system in any future design. A concept can point at one specific mission without asking learners to repeat the entire project.

| Guided playground | Mission IDs → curriculum home | What to check before claiming coverage |
|---|---|---|
| [URL Shortener](../../src/app/playground/url-shortener/course.ts) | wire → 0B, link → 1A, load → 2A, hit and fresh → 2B, share and survive → 2C | Add the network prelude. Separate persistent records in a running simulation from browser draft persistence. |
| [Pastebin](../../src/app/playground/pastebin/learning.ts) | Save and Split → 1B, Expire → 2B after 1B | Revisit expiration after caching. A missing route and insufficient space need different repairs. |
| [Rate Limiter](../../src/app/playground/rate-limiter/learning.ts) | Fixed, Bucket, Rolling and Counter → 2D | Distinguish a shared allowance from the implementation of an atomic update. |
| [Notifications](../../src/app/playground/notifications/learning.ts) | Intake, Delivery, Burst and Consumers → 3A, Recovery → 3B | Keep intake as the first exercise. Show receipts and successful deliveries separately. |
| [Web Crawler](../../src/app/playground/web-crawler/learning.ts) | Discover, Pace, Cycle and Retry → 3C | A claimed URL can still fail. Inspect a retry after a claim. |
| [Chat](../../src/app/playground/chat-application/learning.ts) | simple, offline, outage and idempotent → 4C | Current store and queue flow supports delivery practice. Transport selection is a design extension. |
| [News Feed](../../src/app/playground/news-feed/learning.ts) | assemble, fanout, cache and celebrity → 4D | The queue models write work. Reads still assemble from sources. Avoid claiming a materialized timeline exists. |

### Original labs and case studies

Keep existing links and results during review. Treat a case study as a design brief, a concept as instruction and a lab as a place to gather evidence. When the same system appears in all three, use one project identity.

| Source | Destination and decision |
|---|---|
| URL Shortener and Rate Limiter original labs | Fold estimation, Base62, redirect choices and the atomic Redis race into 1A, 2A and 2D. Retain original routes until equivalent exercises and progress migration are verified. |
| Consistent Hashing and Watermarks | Keep focused experiments at 4B and 5L. Reference them directly from distributed caching and real-time analytics. |
| Hybrid RAG and LLM Serving | Keep specialist experiments at 5O and 5P. Link shared material on caching and evaluation instead of copying it. |

**All 18 catalog case studies**, grouped by the recommended destination. The catalog currently resolves five of these to standalone labs. The grouping reflects the preferred learner destination, including guided playgrounds that the case-study route does not yet use.

| Current relationship | Catalog slugs → destination |
|---|---|
| Guided counterpart available | url-shortener → 0B/1A/2A–C, rate-limiter → 2D, notification-system → 3A–B, chat-application → 4C, news-feed → 4D |
| Prototypes, excluded from completion | file-storage → 1B/4E, api-gateway → 2G, search-autocomplete → 1E/2B then optional 5N |
| Standalone experiment available | realtime-analytics-pipeline → 5L, rag-hybrid-search → 5O, llm-gateway → 5P |
| Proposed design briefs | youtube-streaming → 5D, uber-dispatch → 5D, job-scheduler → 4F, kafka-messaging-system → 3E, ai-agent-orchestrator → 5Q, zero-downtime-sharding → 5F, multi-region-ledger → 5E with 4G |

### Goal-first projects

Start with the closest available experiment. The following extensions are proposals. Product names describe familiar workloads and make no claim about internal architectures. Choose **one** capstone at 5D. Any extra prerequisites below apply only to the chosen project. For a core-only finish, extend News Feed with a regional outage, protect reads during a backlog and compare recovery cost against the original design.

| Goal | Build on | Introduce or extend | Prove it |
|---|---|---|---|
| WhatsApp-style chat | 4C + 5B | Presence, session routing, offline replay | Disconnect, reconnect and deliver each logical message once to the recipient. |
| Twitter-style feed or Instagram-style photos | 4D + 1B | Media processing and fan-out limits | Keep reads responsive after a popular upload. Report stale items and queue depth. |
| Dropbox-style sync | 1B + 4E | Chunk hashes, resumable uploads, version conflicts | Interrupt a transfer and preserve concurrent edits without reuploading unchanged chunks. |
| Netflix-style playback | 1B + 2F | Edge locality, segments, adaptive bitrate | Compare startup time, rebuffering and origin traffic on cold and warm edges. |
| YouTube-style uploads | Playback design + 3B | Transcoding workers, rendition readiness | Retry a failed rendition without duplicating output. Keep available qualities playable. |
| Uber-style dispatch, then food delivery | 1C + 4C + 4F | Location freshness, spatial cells, atomic reservations | Two riders request one driver. Show a single assignment and quantify pickup trade-offs. |
| Ticketing, commerce and payments | 1C + 3B + 4G | Expiring reservations, reconciliation and ledger invariants | Sell the last seat once. Replay a lost payment response and reconcile the order. |
| Distributed cache, queue or database | 4B + 4F, plus 3E for logs | Rebalancing, leader loss, partial writes | Document which keys or records move, which operations pause and what can be lost. |
| Global CDN | 2F + 5E | Regional routing and purge propagation | Remove one region and measure stale content during failover. |
| Collaborative documents | 4C + 4E | Concurrent edits and merge semantics | Reconnect two offline editors and explain the merged document. |
| AI assistant | 5O + 5P | Streaming, retrieval freshness and token economics | Meet a latency budget without returning another tenant’s data. |

## Incremental implementation plan

Each slice ends in a reviewable learner task. The ordering below is for development. A learner can use the earlier dependency tree in any supported order.

| Slice | Deliver first | Acceptance gate |
|---|---|---|
| 0 · Review now | Approve module boundaries, elective placement, first slice and evidence criteria. Keep the CSV as the migration map. | All 231 rows accounted for. Review 18 merges and confirm which advanced material stays elective. |
| 1 · One complete journey | 0A → 0B → 0C → 1A. Write three short concept cards and a worked link example. Reuse Wire a service and Create and open. | A beginner can trace a request, locate the destination, interpret 201/302/404 and explain why a second app can read the same record. No new infrastructure. |
| 2 · Store safely | 1B–D. Reuse Pastebin Save and Split. Add a write race and an access decision as paper exercises. | Learner explains 507 vs 503, chooses one concurrent winner and denies a stranger access. |
| 3 · Scale and protect | 2A–D. Reuse URL Shortener, Pastebin Expire, Rate Limiter, Compare and Estimate. | Preserve load during repair, verify the queue drains, expire both copies and enforce a shared limit. |
| 4 · Deliver reliably | 3A–C. Reuse Notifications and Crawler. | Reconcile delivery totals and retry a claimed page. Run the [beginner scorecard](../beginner-usability.md) across all five challenges before adding new simulation components. |
| 5 · Distribute | 4A–D. Begin with a replica-lag trace and the existing ring. Revisit Chat and News Feed. | Learner distinguishes stale, missing and duplicate results and justifies a partition key. |
| 6 · Operate | 5A–D. Start with a service target and an incident exercise on the existing feed. | Compare two alternatives at equal demand, show user impact and document rollback. |
| 7 · Expand selectively | Add one elective only when a selected project requires it. Suggested first branch is 2F → playback → uploads. | Validate the simpler workload before building the next reusable component. |

### First slice ready for authoring

| Step | Prediction | Evidence | Transfer question |
|---|---|---|---|
| 0A | Will a URL with a missing path reach a working server? | Annotate a DNS lookup, connection, request and 404 response. | What would disappear from the trace if the name could not resolve? |
| 0B | Will a redirect work with only an app and no stored mapping? | Wire traffic → app → database. Identify the writer and owner of state. | What must a replacement app know? |
| 0C | Can the queue grow while requests succeed? | Use the existing traffic preview at 500/s and 1,200/s against 1,000/s. Account for the difference over one second starting empty. | What happens to an existing backlog at exactly 1,000/s? |
| 1A | Will opening the same short code create a new mapping? | Create a link, inspect its key, open it and match the redirect to the stored destination. | How should the service respond if two users ask for the same alias? |

**Definition of done for future work.** Give each lesson a stable ID, one small explanation, one prediction, one observable task, a recovery or counterexample and one transfer question. Use existing mission IDs as evidence. Preserve older earned progress and distinguish a visited page from demonstrated understanding. Require a measured before/after or an explicit design argument. Add a new simulator component only if independent state, connections or capacity are essential. Keep all proposals here pending review.
