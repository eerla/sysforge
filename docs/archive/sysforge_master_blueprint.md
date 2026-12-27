> **Historical snapshot.** For the current version see [the active document](../sysforge_master_blueprint.md) and [beta status](../README.md). Earlier instructions, checklists and priorities are preserved for context only.

# SysForge — Original product blueprint

**Historical vision.** Release numbers, track lists, content targets and implementation priorities below are historical. Use the [beginner beta status](../README.md), [product guide](../product-guide.md) and [current navigation](../navigation.md) for the shipped experience. The active milestone is human validation.

*Interactive visual System Design Labs spanning Traditional & Staff-level Distributed Systems, Data Engineering, and AI / Vector DBs / RAG.*

---

## 1. Project Name Recommendation

**Top Pick: `SysForge`** (`c:\Users\gurub\projects\sysforge`)
- Short, memorable, developer-native, and signals **building/forging real systems** rather than passively reading articles.
- Works equally well for traditional architecture, Staff-level trade-offs, Data Engineering, and AI/RAG systems.

**Runner-ups (if you want alternatives):**
- **`ArchLab`** — clean and academic/lab-oriented.
- **`TraceLab`** — emphasizes live packet/query tracing and visual debugging.
- **`ScaleCraft`** — emphasizes scaling, simulation, and hands-on craft.
- **`NodeForge`** — emphasizes drag-and-drop node graphs and wiring.

> Tip: Before buying a domain, verify availability for `sysforge.dev`, `sysforge.io`, or `usesysforge.com` (or equivalent for your chosen name).

---

## 2. Detailed Problem Statement

### The Problem
Software engineers, data engineers, and AI engineers preparing for Senior/Staff interviews—or designing production systems—are stuck between three flawed learning options:

1. **Static text & diagrams** *(books, blogs, ByteByteGo-style guides):* Great for vocabulary, weak for intuition. You read *"add a cache"* or *"use HNSW with `efSearch=64`"* without ever *feeling* what happens during a cache stampede, a hot-key skew, or a filtered vector query returning zero results.
2. **Passive video & AI chat** *(YouTube, ChatGPT):* Easy to consume, hard to retain, and rarely forces concrete trade-off decisions under latency, cost, and reliability constraints.
3. **Heavy cloud sandboxes** *(spinning up real Kafka, Postgres, Qdrant, Kubernetes):* Slow, expensive, noisy, and focused on DevOps YAML rather than architectural trade-offs.

On top of that, **the syllabus is fragmented across three worlds:**
- Classic distributed systems (CAP, Raft, sharding, caching, queues),
- Data engineering systems (watermarks, windowing, lakehouses, skew/shuffle, CDC),
- Modern AI systems (chunking, hybrid search, vector indexing, reranking, ACL filtering, KV-cache/TTFT/TPOT, semantic caching, LLM gateways, agents).

No single lightweight, browser-based platform lets engineers **learn the mental model → tweak parameters visually → break and fix a failing architecture → defend the trade-offs in a quiz.**

### Target Users
1. **Mid → Senior → Staff Software Engineers** preparing for system design interviews (highest proven willingness to pay).
2. **Data Engineers** stepping up into architecture/Staff roles covering streaming, lakehouses, and reliability.
3. **Backend / Full-Stack Engineers transitioning to AI Engineering** who understand REST and Postgres but need practical intuition for RAG, vector DBs, latency, and token economics.

### Proposed Solution
A **100% client-side, zero-infra-cost interactive lab platform** where every topic follows one tight 5–10 minute loop:
1. **Visual Primer (Theory):** Crisp, no-fluff intuition — *what breaks, why it matters, when NOT to use it*.
2. **Interactive Sandbox:** One of 5 reusable config-driven simulation engines running live in the browser (latency, throughput, recall@k, memory, cost, consistency).
3. **Break & Fix Objective:** Real production constraint (e.g., *"p99 hit 4.2s and ACL leaked HR docs — fix it without exceeding \$0.01/query"*).
4. **Trade-off Quiz:** 3–5 Staff-level scenario questions with instant reasoning.

### Explicit Non-Goals (v1)
- No live hosted Kubernetes/Kafka/Pinecone containers per user (kills unit economics).
- No generic "AI wrapper" essay walls.
- No custom one-off React app for each of the ~215 topics (use the 5 config-driven engines instead).
- No heavy backend/auth wall blocking free flagship demos.

---

## 3. Architecture: 5 Reusable Config-Driven Lab Engines

This is what makes covering ~215+ topics realistic for a solo developer. Each topic is a typed config file (`src/content/...`) fed into one of 5 engines:

| Engine ID | Engine Name | Core Interaction | Output Metrics |
|---|---|---|---|
| **`FLOW`** | **Flow & Load Simulator** | Drag/wire nodes (React Flow), tune QPS, replicas, cache hit rate, timeouts, retries, batching, routing | p50/p95/p99 latency, throughput, error %, \$/mo, SLO pass/fail |
| **`STEP`** | **State & Protocol Stepper** | Actor lanes + event timeline with **Step / Drop Packet / Kill Leader / Inject Duplicate / Partition** | State transitions, consistency anomalies, data loss/duplication flags |
| **`DATA`** | **Data Structure & Index Lab** | Interactive canvas to insert/query/evict keys, move shards, adjust chunk size, `M`/`efSearch`, or hybrid weights | Hops, RAM/disk I/O, write/read amp, Recall@K, hot-shard skew % |
| **`CALC`** | **Capacity & Trade-off Estimator** | Sliders for DAU, QPS, payload, retention, model size, SLA → side-by-side architecture comparison | Peak QPS, storage/yr, bandwidth, RAM, GPU/KV-cache, \$/mo |
| **`ADR`** | **Trade-off & Quiz Evaluator** | Scenario prompt, Architecture Decision Record builder, and Staff-level multi-choice trade-offs | Rubric score, blind-spot feedback, interview talking points |

---

## 4. Exhaustive De-Duplicated Master Curriculum

*(Merges your **Traditional List**, **Data Engineering List**, **Staff Software Engineer Roadmap**, **AI / RAG / Vector DBs**, and **Applied System Design Problems** — duplicates removed, every topic mapped to an Engine + Build Phase.)*

Legend: **P1** = Phase 1 MVP (Launchable v1) · **P2** = Phase 2 · **P3** = Phase 3 · **P4** = Phase 4

---

### Track 1: Core System Design Fundamentals (`15 topics`)
- [ ] Scalability: Vertical vs. Horizontal *(CALC, P2)*
- [ ] Latency vs. Throughput *(FLOW, P1)*
- [ ] Availability vs. Reliability *(CALC, P2)*
- [ ] Fault Tolerance, Resilience & Redundancy *(FLOW, P2)*
- [ ] CAP Theorem *(STEP, P1)*
- [ ] PACELC Theorem *(STEP, P2)*
- [ ] Consistency Models (Strong, Eventual, Causal, Read-your-writes) *(STEP, P2)*
- [ ] ACID vs. BASE *(STEP, P2)*
- [ ] SLAs, SLOs, SLIs & Error Budgets *(CALC, P2)*
- [ ] Back-of-the-Envelope Estimation *(CALC, P1)*
- [ ] Performance Modeling & Little's Law *(CALC, P2)*
- [ ] Queueing Theory (Utilization vs. Tail Latency) *(FLOW, P2)*
- [ ] Capacity Planning *(CALC, P2)*
- [ ] Amdahl's Law *(CALC, P3)*
- [ ] Bottleneck Identification *(FLOW, P2)*

### Track 2: Networking & Communication (`15 topics`)
- [ ] DNS & DNS Resolution *(STEP, P2)*
- [ ] TCP vs. UDP *(STEP, P2)*
- [ ] HTTP/1.1 vs. HTTP/2 vs. HTTP/3 *(STEP, P2)*
- [ ] TLS & HTTPS Handshake *(STEP, P3)*
- [ ] REST vs. GraphQL vs. gRPC *(ADR, P2)*
- [ ] WebSockets vs. Server-Sent Events (SSE) vs. Long Polling *(STEP, P2)*
- [ ] Reverse Proxies *(FLOW, P2)*
- [ ] Load Balancing: L4 vs. L7 & Algorithms *(FLOW, P1)*
- [ ] API Gateways *(FLOW, P2)*
- [ ] CDNs & Edge Computing *(FLOW, P2)*
- [ ] Rate Limiting (Token Bucket, Leaky Bucket, Sliding Window) *(FLOW, P1)*
- [ ] Connection Pooling *(FLOW, P2)*
- [ ] Keep-Alive & Connection Reuse *(STEP, P3)*
- [ ] Network Timeouts, Retries & Partial Failures *(FLOW, P2)*
- [ ] Service Discovery *(FLOW, P3)*

### Track 3: Database Internals & Storage Engines (`22 topics`)
- [ ] SQL vs. NoSQL Selection *(ADR, P2)*
- [ ] Object vs. Block vs. File / Blob Storage *(CALC, P2)*
- [ ] Distributed File Systems *(DATA, P3)*
- [ ] B-Trees & B+ Trees *(DATA, P2)*
- [ ] LSM Trees (Memtable, SSTable, Compaction) *(DATA, P2)*
- [ ] Database Indexing (Clustered, Secondary, Composite, Covering) *(DATA, P2)*
- [ ] Query Execution & Optimization *(DATA, P3)*
- [ ] Normalization vs. Denormalization *(ADR, P3)*
- [ ] Database Replication (Leader-Follower, Multi-Leader, Leaderless) *(STEP, P2)*
- [ ] Read Replicas & Replication Lag *(FLOW, P2)*
- [ ] Database Sharding & Partitioning Strategies *(DATA, P1)*
- [ ] Consistent Hashing *(DATA, P1)*
- [ ] Database Transactions & Isolation Levels *(STEP, P2)*
- [ ] MVCC (Multi-Version Concurrency Control) *(STEP, P3)*
- [ ] Optimistic vs. Pessimistic Locking *(STEP, P2)*
- [ ] Write-Ahead Logging (WAL) *(STEP, P2)*
- [ ] Distributed Transactions & Two-Phase Commit (2PC) *(STEP, P3)*
- [ ] Saga Pattern (Orchestration vs. Choreography) *(STEP, P2)*
- [ ] Change Data Capture (CDC) *(FLOW, P2)*
- [ ] Zero-Downtime Data Migration *(STEP, P3)*
- [ ] Data Compression, Hot vs. Cold Storage & Tiering *(CALC, P3)*
- [ ] Backup & Point-in-Time Recovery (PITR) *(CALC, P3)*

### Track 4: Distributed Systems & Consensus (`19 topics`)
- [ ] Distributed System Fundamentals & Fallacies *(ADR, P2)*
- [ ] Clock Synchronization, Logical Clocks & Vector Clocks *(STEP, P3)*
- [ ] Consensus Algorithms: Raft & Paxos *(STEP, P2)*
- [ ] Leader Election *(STEP, P2)*
- [ ] Quorum-Based Reads & Writes (`R + W > N`) *(STEP, P2)*
- [ ] Distributed Locks & Leases *(STEP, P2)*
- [ ] Fencing Tokens *(STEP, P3)*
- [ ] Split-Brain Problem & Prevention *(STEP, P2)*
- [ ] Network Partition Handling *(STEP, P2)*
- [ ] Linearizability vs. Serializability *(STEP, P3)*
- [ ] Causal Consistency *(STEP, P3)*
- [ ] Idempotency & Idempotency Keys *(STEP, P2)*
- [ ] Exactly-Once Processing Semantics *(STEP, P2)*
- [ ] Conflict Resolution (LWW, Vector Clocks) *(STEP, P3)*
- [ ] CRDTs (Conflict-Free Replicated Data Types) *(DATA, P4)*
- [ ] Distributed Snapshots *(STEP, P4)*
- [ ] Failure Detection, Heartbeats & Gossip Protocol *(STEP, P3)*
- [ ] Distributed Coordination (ZooKeeper / etcd) *(ADR, P3)*
- [ ] Hot Keys & Hot Partitions *(DATA, P2)*

### Track 5: Caching Systems (`14 topics`)
- [ ] Cache-Aside (Lazy Loading) *(STEP, P1)*
- [ ] Read-Through Caching *(STEP, P2)*
- [ ] Write-Through Caching *(STEP, P2)*
- [ ] Write-Behind (Write-Back) Caching *(STEP, P2)*
- [ ] Cache Eviction Policies: LRU, LFU, FIFO *(DATA, P1)*
- [ ] Cache Invalidation Strategies *(STEP, P2)*
- [ ] Cache Stampede & Thundering Herd *(FLOW, P1)*
- [ ] Distributed Caching & Consistent Hashing Integration *(FLOW, P2)*
- [ ] Multi-Level Caching (L1/L2/CDN) *(FLOW, P2)*
- [ ] Cache Consistency & Stale Reads *(STEP, P3)*
- [ ] Negative Caching (Cache Penetration) *(FLOW, P3)*
- [ ] Cache Warming *(FLOW, P3)*
- [ ] TTL & Cache Expiration (Jitter) *(CALC, P2)*
- [ ] Redis vs. Memcached *(ADR, P2)*

### Track 6: Messaging & Event-Driven Architecture (`19 topics`)
- [ ] Message Queues vs. Event Streams *(FLOW, P2)*
- [ ] Publish-Subscribe Pattern *(FLOW, P2)*
- [ ] Message Brokers Overview *(ADR, P3)*
- [ ] Kafka Architecture & Partitioned Event Logs *(DATA, P2)*
- [ ] Consumer Groups & Rebalancing *(FLOW, P2)*
- [ ] Message Ordering Guarantees *(STEP, P2)*
- [ ] At-Most-Once, At-Least-Once & Exactly-Once Effects *(STEP, P2)*
- [ ] Dead Letter Queues (DLQs) & Poison Message Handling *(FLOW, P2)*
- [ ] Retry Queues, Exponential Backoff & Jitter *(FLOW, P2)*
- [ ] Backpressure *(FLOW, P2)*
- [ ] Event Sourcing *(STEP, P3)*
- [ ] CQRS *(FLOW, P3)*
- [ ] Transactional Outbox Pattern *(STEP, P2)*
- [ ] Eventual Consistency in Event-Driven Systems *(STEP, P3)*
- [ ] Schema Evolution & Schema Registry *(ADR, P3)*
- [ ] Event Replay & Offsets *(DATA, P2)*
- [ ] Duplicate Event Handling *(STEP, P2)*
- [ ] Webhook Delivery Systems *(FLOW, P3)*
- [ ] Batching & Compression in Streams *(CALC, P3)*

### Track 7: Microservices & Architecture Patterns (`18 topics`)
- [ ] Monolith vs. Modular Monolith vs. Microservices *(ADR, P2)*
- [ ] Domain-Driven Design (DDD) & Bounded Contexts *(ADR, P3)*
- [ ] Anti-Corruption Layer *(ADR, P3)*
- [ ] Hexagonal (Ports & Adapters) Architecture *(ADR, P4)*
- [ ] Backend for Frontend (BFF) *(FLOW, P3)*
- [ ] API Gateway Pattern *(FLOW, P2)*
- [ ] Circuit Breaker Pattern *(FLOW, P1)*
- [ ] Bulkhead Pattern *(FLOW, P2)*
- [ ] Timeout & Retry Budgets *(FLOW, P2)*
- [ ] Load Shedding *(FLOW, P3)*
- [ ] Graceful Degradation *(FLOW, P3)*
- [ ] Strangler Fig Migration Pattern *(STEP, P3)*
- [ ] Service Mesh & Sidecar Pattern *(FLOW, P3)*
- [ ] Orchestration vs. Choreography *(STEP, P2)*
- [ ] Database per Service *(ADR, P3)*
- [ ] Dependency Management Between Services *(ADR, P4)*
- [ ] Synchronous vs. Asynchronous Boundaries *(ADR, P2)*
- [ ] Plugin / Modular Extensibility Patterns *(ADR, P4)*

### Track 8: Reliability & Resilience Engineering (`17 topics`)
- [ ] Single Points of Failure (SPOF) *(FLOW, P2)*
- [ ] Active-Active vs. Active-Passive *(FLOW, P2)*
- [ ] Multi-AZ Architecture *(FLOW, P2)*
- [ ] Multi-Region Architecture & Failover *(FLOW, P3)*
- [ ] Disaster Recovery: RPO vs. RTO *(CALC, P2)*
- [ ] Health Checks (Liveness, Readiness, Startup) *(STEP, P3)*
- [ ] Retry Storms & Cascading Failures *(FLOW, P2)*
- [ ] Overload Protection & Adaptive Concurrency *(FLOW, P3)*
- [ ] Brownout Strategies *(FLOW, P3)*
- [ ] Fault Injection & Chaos Engineering *(FLOW, P3)*
- [ ] Graceful Shutdown & Connection Draining *(STEP, P3)*
- [ ] Zero-Downtime Deployments *(STEP, P3)*
- [ ] Error Budgets & Burn-Rate Alerts *(CALC, P3)*
- [ ] Incident Management & Severity Tiers *(ADR, P3)*
- [ ] Blameless Postmortems *(ADR, P4)*
- [ ] Reliability / Load Testing Strategies *(CALC, P3)*
- [ ] Multi-Region Data Residency & Compliance *(ADR, P4)*

### Track 9: Security Architecture (`14 topics`)
- [ ] Authentication vs. Authorization *(ADR, P2)*
- [ ] OAuth 2.0 Flows *(STEP, P2)*
- [ ] OpenID Connect (OIDC) *(STEP, P3)*
- [ ] JWT vs. Session-Based Authentication *(STEP, P2)*
- [ ] RBAC vs. ABAC vs. ReBAC *(DATA, P3)*
- [ ] Zero Trust Architecture *(ADR, P3)*
- [ ] TLS & mTLS *(STEP, P3)*
- [ ] Secrets Management *(ADR, P3)*
- [ ] Encryption at Rest & in Transit *(ADR, P3)*
- [ ] Key Management & Rotation (KMS / Envelope Encryption) *(STEP, P3)*
- [ ] API Security (Injection, SSRF, Authz Bypass) *(ADR, P3)*
- [ ] DDoS Protection & WAF *(FLOW, P3)*
- [ ] Rate Limiting & Abuse Prevention *(FLOW, P2)*
- [ ] Multi-Tenant Isolation (Silo, Bridge, Pool) & Threat Modeling *(ADR, P3)*

### Track 10: Infrastructure & Cloud Architecture (`14 topics`)
- [ ] Containers & Container Orchestration *(FLOW, P3)*
- [ ] Kubernetes Architecture (Control Plane, Pods, Services) *(FLOW, P3)*
- [ ] Autoscaling (HPA, VPA, Event-Driven / KEDA) *(FLOW, P3)*
- [ ] Stateless vs. Stateful Services *(ADR, P2)*
- [ ] Infrastructure as Code (IaC) *(ADR, P4)*
- [ ] Immutable Infrastructure *(ADR, P4)*
- [ ] Blue-Green Deployments *(STEP, P2)*
- [ ] Canary Deployments *(STEP, P2)*
- [ ] Rolling Updates *(STEP, P3)*
- [ ] Feature Flags & Progressive Delivery *(STEP, P3)*
- [ ] Global Load Balancing & Multi-Region Traffic Routing *(FLOW, P3)*
- [ ] Resource Isolation, Quotas & Noisy Neighbor Mitigation *(FLOW, P3)*
- [ ] Cost-Aware Architecture (FinOps) *(CALC, P2)*
- [ ] Serverless vs. Containers vs. VMs *(CALC, P3)*

### Track 11: Observability & Production Operations (`13 topics`)
- [ ] Logs, Metrics & Traces (The Three Pillars) *(ADR, P2)*
- [ ] Distributed Tracing & Context Propagation *(STEP, P2)*
- [ ] OpenTelemetry Architecture *(FLOW, P3)*
- [ ] RED Metrics (Rate, Errors, Duration) *(CALC, P2)*
- [ ] USE Metrics (Utilization, Saturation, Errors) *(CALC, P3)*
- [ ] Tail Latency: P50 / P95 / P99 / P99.9 *(CALC, P2)*
- [ ] Monitoring, Alerting & Alert Fatigue *(ADR, P3)*
- [ ] SLI/SLO Design & Alert Routing *(CALC, P3)*
- [ ] Capacity Monitoring & Forecasting *(CALC, P3)*
- [ ] Performance & Continuous Profiling *(ADR, P4)*
- [ ] Root Cause Analysis (RCA) *(ADR, P4)*
- [ ] Incident Response & Runbooks *(ADR, P4)*
- [ ] Production Readiness Reviews (PRR) *(ADR, P4)*

### Track 12: Data Engineering System Design *(15 topics — Differentiator #1)*
- [ ] Batch vs. Stream Processing *(FLOW, P1)*
- [ ] Lambda vs. Kappa Architecture *(FLOW, P2)*
- [ ] Data Lake vs. Data Warehouse vs. Lakehouse (Iceberg/Delta) *(ADR, P2)*
- [ ] ETL vs. ELT *(FLOW, P2)*
- [ ] Data Partitioning, Bucketing & Clustering *(DATA, P1)*
- [ ] Stream Processing: Event Time vs. Processing Time *(STEP, P1)*
- [ ] Watermarks & Windowing (Tumbling, Sliding, Session) *(STEP, P1)*
- [ ] Checkpointing & Fault Recovery *(STEP, P2)*
- [ ] Data Deduplication (Exact & Approximate / HyperLogLog) *(DATA, P2)*
- [ ] Schema Evolution & Schema Registry *(ADR, P2)*
- [ ] Data Quality, Contracts & Validation *(ADR, P2)*
- [ ] Data Lineage & Impact Analysis *(DATA, P3)*
- [ ] Incremental Processing & Late-Arriving Data *(STEP, P2)*
- [ ] Data Skew & Shuffle Optimization *(DATA, P1)*
- [ ] Distributed Query Execution (Map/Reduce, Broadcast vs. Sort-Merge Join) *(DATA, P2)*

### Track 13: AI, Vector DBs, RAG & Agent Systems *(18 topics — Differentiator #2)*
- [ ] Embeddings & Vector Similarity (Cosine, Dot Product, L2) *(DATA, P1)*
- [ ] Chunking Strategies (Fixed, Recursive, Semantic, Parent-Child) *(DATA, P1)*
- [ ] Vector Indexing: Brute Force vs. IVF vs. HNSW (`M`, `efSearch`) *(DATA, P1)*
- [ ] Product Quantization & Binary Quantization (RAM vs. Recall) *(CALC, P2)*
- [ ] Vector DB Trade-offs (`pgvector` vs. Qdrant/Pinecone/Milvus/Weaviate) *(ADR, P1)*
- [ ] Hybrid Search (BM25 + Dense Vector + Reciprocal Rank Fusion) *(DATA, P1)*
- [ ] Cross-Encoder Reranking (Precision vs. Latency) *(FLOW, P1)*
- [ ] Multi-Tenant ACLs: Pre-Filtering vs. Post-Filtering *(FLOW, P1)*
- [ ] RAG Ingestion & Freshness Sync (CDC / Webhooks / Deletes) *(FLOW, P2)*
- [ ] Context Window Management, Token Budgets & "Lost in the Middle" *(CALC, P2)*
- [ ] Semantic Caching & Prompt Caching *(FLOW, P1)*
- [ ] LLM Latency Anatomy: TTFT, TPOT & Streaming *(CALC, P1)*
- [ ] KV-Cache Memory, Continuous Batching & GPU Sizing *(CALC, P2)*
- [ ] Model Routing (Small/Fast vs. Frontier Models) & Fallbacks *(FLOW, P2)*
- [ ] AI Agent Loops, Tool Calling & Memory Architecture *(STEP, P2)*
- [ ] Guardrails, PII Redaction & Prompt Injection Defense *(FLOW, P2)*
- [ ] Evaluation Pipelines (Recall@K, Faithfulness, Regression Golden Sets) *(ADR, P2)*
- [ ] Fine-Tuning vs. RAG vs. Long-Context Trade-offs *(ADR, P2)*

### Track 14: Staff-Level Architecture & Technical Leadership *(18 topics — Differentiator #3)*
- [ ] Architecture Trade-Off Analysis *(ADR, P2)*
- [ ] Architecture Decision Records (ADRs) *(ADR, P2)*
- [ ] Evolutionary Architecture & Fitness Functions *(ADR, P3)*
- [ ] Technical Debt Management & Paydown Strategy *(ADR, P3)*
- [ ] Build vs. Buy vs. Open-Source Decisions *(CALC, P2)*
- [ ] Cost vs. Performance vs. Reliability Triangle *(CALC, P2)*
- [ ] Migration Strategies (Dual-Write, Shadow Reads, Expand-Contract) *(STEP, P2)*
- [ ] Backward Compatibility & API Versioning *(ADR, P3)*
- [ ] Cross-Team Architecture & RFC Process *(ADR, P3)*
- [ ] Platform Engineering & Golden Paths *(ADR, P3)*
- [ ] Multi-Tenant Architecture Economics *(CALC, P3)*
- [ ] System Ownership Boundaries (Conway's Law / Team Topologies) *(ADR, P4)*
- [ ] Organizational Scaling & Decoupling *(ADR, P4)*
- [ ] Architectural Governance & Guardrails *(ADR, P4)*
- [ ] Long-Term Capacity & Cost Forecasting *(CALC, P3)*
- [ ] Technical Risk Assessment & Blast-Radius Analysis *(ADR, P3)*
- [ ] Designing for Operability & On-Call Empathy *(ADR, P4)*
- [ ] Designing for Maintainability & Simplicity *(ADR, P4)*

---

### Applied System Design Labs (`15 Case Studies`)

**Classic Interview Problems (10):**
1. **URL Shortener** — hashing, read/write ratio, caching, analytics *(P1)*
2. **Distributed Rate Limiter** — Redis, token bucket, sliding window, race conditions *(P1)*
3. **Notification System** — queues, retries, DLQ, provider failover, user preferences *(P2)*
4. **Chat Application** — WebSockets, presence, message ordering, fan-out *(P2)*
5. **News Feed** — fan-out on write vs. read, celebrity hot keys, caching *(P2)*
6. **YouTube / Video Streaming** — object storage, transcoding DAG, adaptive bitrate, CDN *(P3)*
7. **Uber / Geospatial Dispatch** — H3/S2/geohash, real-time location stream, matching *(P3)*
8. **Distributed Job Scheduler** — leases, fencing tokens, retries, fault recovery *(P2)*
9. **Kafka-like Messaging System** — partitioned append log, replication, ISR, consumer offsets *(P2)*
10. **Real-Time Analytics Pipeline** — streaming, watermarks, windowing, dedup, exactly-once effects *(P1)*

**Modern AI & Staff Flagships (5 — Differentiators):**
11. **Enterprise Multi-Tenant RAG Assistant** — chunking, hybrid search, reranking, ACL pre-filtering, freshness sync, citations *(P1)*
12. **High-Scale LLM Gateway** — semantic cache, prompt cache, rate limiting by tokens, model routing, fallbacks *(P2)*
13. **Multi-Step AI Agent Orchestrator** — tool sandboxing, loop limits, cost caps, checkpointing, human-in-the-loop *(P3)*
14. **Zero-Downtime Database Sharding Migration** — dual-write, backfill, shadow read verify, cutover, rollback *(P3)*
15. **Multi-Region Active-Active Payment Ledger** — idempotency, outbox, Saga, reconciliation, RPO/RTO *(P3)*

---

## 5. Proposed Repository Layout (`c:\Users\gurub\projects\sysforge`)

```text
sysforge/
├── src/
│   ├── app/
│   │   ├── page.tsx                  # Landing + 14-track interactive roadmap
│   │   ├── tracks/[trackId]/page.tsx # Track overview & progress
│   │   ├── labs/[slug]/page.tsx      # Unified Lab Shell (Theory | Simulator | Challenge | Quiz)
│   │   └── problems/[slug]/page.tsx  # Full case study sandboxes
│   ├── engines/
│   │   ├── flow-sim/                 # Engine 1: React Flow + latency/QPS/cost math
│   │   ├── protocol-stepper/         # Engine 2: Actor lanes + packet drop/partition stepper
│   │   ├── data-lab/                 # Engine 3: Hashing, HNSW, LSM, Eviction, Chunking/RAG
│   │   ├── capacity-calc/            # Engine 4: Back-of-the-envelope & LLM sizing
│   │   └── quiz-evaluator/           # Engine 5: Trade-off quizzes + ADR rubric checker
│   ├── content/
│   │   ├── catalog.ts                # All 14 tracks + 15 problems metadata
│   │   ├── tracks/                   # Config-driven topic JSON/TS files
│   │   └── datasets/                 # Tiny pre-computed sample corpora (RAG chunks, scores)
│   └── components/
│       └── lab-shell/                # Shared header, tabs, progress tracker, localStorage state
├── public/
├── package.json
└── README.md
```

**Tech Stack:** Next.js (App Router) + TypeScript + Tailwind CSS + `lucide-react` + `@xyflow/react` (for Engine 1) — **100% static/client-side first** (hosts for ~\$0 on Vercel or Cloudflare Pages).

---

## 6. Development Roadmap (10–15 hrs/week)

### Phase 0 — Concept Proof & Sample Check *(Week 1)*
- Lock project name & repo structure.
- Review the interactive RAG Lab sample (`rag_lab_sample.html`).
- Define strict JSON schema for a Lab Definition (`theory`, `engineType`, `initialConfig`, `challenge`, `quiz`).

### Phase 1 — Launchable MVP (`v0.1`, Weeks 2–5)
- Scaffold Next.js app + clean dark/light UI shell + **complete 14-track + 15-problem syllabus** (with status badges).
- Build **3 core engines:** `DATA`, `FLOW`, and `ADR/Quiz`.
- Ship **8–10 flagship labs** (mix of AI/RAG, Data Eng, and Classic):
  - *AI:* **RAG Chunking & Hybrid Search Lab** (free), **HNSW Vector DB Lab** (free), **LLM Latency & Cost Calculator**
  - *Data Eng:* **Watermarks & Late Data** (free), **Data Skew & Partitioning**
  - *Core/Classic:* **Consistent Hashing Ring**, **Rate Limiter**, **Cache Stampede & LRU/LFU**, **URL Shortener**
- Add early-bird checkout/waitlist (**\$29–\$49 one-time**) + `localStorage` progress.
- **Validation Gate:** Post 3 free labs individually (`Show HN`, `r/LLMDevs`, `r/dataengineering`, `r/softwareengineering`, LinkedIn). Target: **25+ waitlist/emails or first 5 pre-orders** before building Phase 2.

### Phase 2 — Engine Expansion & Breadth (`v0.5`, Weeks 6–10)
- Build remaining 2 engines: `STEP` (Protocol Stepper) and `CALC` (Capacity Estimator).
- Batch-author **50+ high-demand topics** across Tracks 1–6, 12, and 13 using the config schema.
- Ship Case Studies #3, #4, #5, #8, #9, #12 (*Notifications, Chat, News Feed, Job Scheduler, Kafka-like Log, LLM Gateway*).

### Phase 3 — Full Staff, Data & AI Library (`v1.0`, Weeks 11–18)
- Complete Tracks 7–11 & 14 (including interactive **ADR builder** templates for Staff interviews).
- Complete remaining Case Studies (*YouTube, Uber, AI Agent Orchestrator, Zero-Downtime Migration, Multi-Region Ledger*).
- Add user accounts, cross-device progress sync, and raise price to **\$79–\$99/yr** (or \$15–\$19/mo).

### Phase 4 — Growth & Optional Depth (`Post-v1.0`)
- Optional **"BYO API Key" Real Mode** on AI labs (lets users run live embeddings/LLM calls safely from their browser).
- Shareable architecture permalink cards (built-in viral loop!).
- Team/enterprise seat licensing for engineering orgs.




The 5 Reusable Lab Engines
Engine	What the user does	Topics & Problems it powers (all at once)
1. Flow & Load Simulator (React Flow + live packet/metric sim)	Drag/wire nodes, tweak QPS/cache hit/replicas/timeouts, watch requests flow and p99 latency, error rate, and cost update live. Must satisfy target SLOs to "pass."	Load Balancers, API Gateways, Reverse Proxy, CDN, Rate Limiting, Circuit Breaker, Bulkhead, Backpressure, Queues/Pub-Sub, Kafka Consumer Groups, Retries/DLQ, RAG Pipelines, All 10 Design Problems (URL Shortener → Real-Time Analytics)
2. State & Protocol Stepper (timeline + actor lanes)	Click Step / Drop Packet / Kill Leader / Inject Duplicate and watch exact message ordering & state transitions animate.	CAP Theorem, Strong/Eventual/Causal Consistency, Raft Leader Election, Split-Brain, Quorums, Saga, OAuth 2.0/OIDC, JWT vs Session, Cache-Aside / Write-Through / Write-Behind, Isolation Levels, Locking, TCP vs UDP, WebSockets vs SSE, Event Time vs Processing Time & Watermarks
3. Data Structure & Index Lab (interactive canvas)	Insert/lookup/delete keys, add/remove nodes, tune index params, watch hops, evictions, RAM, and recall live.	Consistent Hashing Ring, LRU/LFU/FIFO Eviction, B-Tree vs LSM-Tree, DB Indexing & Sharding/Partitioning, Data Skew & Shuffle, HNSW / IVF Vector Search, Chunking + BM25/Vector Hybrid Search (RRF)
4. Capacity & Trade-off Estimator (live math + comparison)	Plug in DAU, read/write ratio, payload size, model size, retention → get QPS, storage, bandwidth, RAM, and $ / month breakdown across architectures.	Back-of-the-Envelope Estimation, SQL vs NoSQL, Redis vs Memcached, Hot/Cold Tiering, LLM TTFT / TPOT / KV-Cache / Token Cost, sizing math for URL Shortener, YouTube, Chat, Uber
5. Scenario Evaluator & Quiz (declarative rules)	Validates the user’s wired diagram + answers 3–5 interview-style trade-off questions with instant reasoning (e.g., "Why did your design fail under a 10× hotspot?").	Every single topic + every "Break & Fix" challenge across all 12 tracks



How to organize the full curriculum (so it stands out)

Keep all 12 tracks visible on the roadmap/sidebar from day one (great for SEO + credibility), grouped into clear tiers:

Tracks 1–9: Your exact traditional curriculum (Fundamentals → Networking → Databases → Caching → Distributed Systems → Messaging → Microservices → Storage → Security & Observability).
Track 10 (Your Edge #1): Data Engineering System Design (Batch/Stream, Lambda/Kappa, Lakehouse, Watermarks/Windowing, Skew/Shuffle, CDC, Schema Evolution, Checkpointing).
Track 11 (Your Edge #2): AI, Vector DBs & RAG System Design (Embeddings, Chunking, HNSW/IVF, Hybrid Search + Reranking, ACL pre- vs post-filtering, Semantic Caching, KV-Cache/TTFT/TPOT, LLM Routing, Agent Loops & Guardrails, Eval).
Track 12: 12 Applied System Design Labs — your 10 classic problems plus 2 modern flagships:
Design an Enterprise Multi-Tenant RAG Assistant
Design a High-Scale AI Agent / LLM Gateway


Realistic phased build plan (don’t boil the ocean)

Phase 1 — Ship & validate in ~3–5 weeks (Launchable v1) Build the shell + 3 engines (Flow Simulator, Data Structure Lab, Quiz/Evaluator) + ~10 flagship labs spanning your best hooks:

AI / RAG: RAG Chunking & Hybrid Search Lab, HNSW Vector DB Lab, LLM Cost/Latency Lab
Data Eng: Watermarks & Late Data Stepper, Data Skew & Partitioning Lab
Traditional + Case Studies: Consistent Hashing Ring, Rate Limiter (Token Bucket vs Sliding Window), Cache Stampede/Eviction, Design a URL Shortener, Design a Rate Limiter, Design a Real-Time Analytics Pipeline
Show the entire 12-track syllabus publicly with interactive previews + "In Development" tags + early-bird waitlist/checkout ($29–$49 one-time).

Phase 2 — Months 2–3 (only after people actually use/pay) Add Engine 2 (State/Protocol Stepper) and Engine 4 (Capacity Estimator), unlock Tracks 1–9 theory + quizzes quickly using config files, and add the next 4 case studies (Notification System, Chat, News Feed, Kafka-like Log).

Phase 3 — Months 4+ Finish the remaining case studies (YouTube, Uber, Distributed Job Scheduler, Enterprise RAG, LLM Gateway), add progress tracking, interview rubric scoring, and optional "BYO API key" real-mode execution for AI labs.

Honest positioning & pricing tip
Lead with the two things nobody else nails visually: "Interactive System Design Labs — Traditional, Data Engineering, and AI/RAG — in your browser."
Free funnel: Make 3 labs 100% free with zero login (1 AI/RAG, 1 Data Eng, 1 Distributed Systems) so they’re effortlessly shareable on Hacker News, Reddit, and LinkedIn.
Keep it 100% client-side: Zero server compute, zero vector DB bills, zero OpenAI bill, instant interaction, ~$0 hosting on Vercel/Cloudflare Pages.
Monetization: Start at $29–$49 one-time early access (lifetime for v1), then raise to $79–$99/yr (or $15–$19/mo) once all 12 tracks + 12 case studies are live.
