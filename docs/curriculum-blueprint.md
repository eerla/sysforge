# Learning path · Current curriculum

[Product design](sysforge_master_blueprint.md) · [Full concept sequence](layer-a-curriculum.md) · [Lab instructions](product-guide.md#build) · [Retired six-level proposal](archive/curriculum-blueprint.md)

## Concepts on the roadmap

| Level | Focus | Status |
| --- | --- | --- |
| 1 · Foundations | Follow a request, measure latency and throughput, find capacity limits and compare scaling strategies | 1–4 live |
| 2 · Traffic management and performance | Route traffic, reuse cached reads and handle overload | 5–7 live |
| 3 · Data and storage | Explore indexing, replication and sharding | 8–10 live |
| 4 · Distributed communication | Synchronous and asynchronous work, queues and workers, consistency, concurrency and idempotency | 11–15 planned |
| 5 · Reliability and resilience | Timeouts, retries, circuit breakers, availability and failover, observability and capacity planning | 16–20 planned |

The [roadmap definitions](../src/components/learning/layerA.ts) own order and prerequisites. Planned topics have descriptions only. Some of these ideas are already taught inside working labs. Standalone experiments and lab missions count separately.

## Guided Build in Labs

Use [View missions](http://localhost:3000/practice) to see each sequence. Every card pairs tasks with concepts, marks completed work and highlights the first unfinished mission. All missions remain selectable.

| Lab in display order | Guided sequence | What to demonstrate |
| --- | --- | --- |
| [URL Shortener](../src/app/playground/url-shortener/course.ts) · 9 | Wire a service → Create and open → Find the limit → Reuse a read → Change venue → Share traffic → Lose a server → Share database reads → Divide the links | Trace the saved record, diagnose a growing queue and explain trade-offs in caching, routing, replication and partitioning |
| [Pastebin](../src/app/playground/pastebin/learning.ts) · 3 | Storage budgets → Metadata and objects → Shared deadlines | Separate references from large bodies and coordinate expiry |
| [Rate Limiter](../src/app/playground/rate-limiter/learning.ts) · 4 | Clock boundaries → Token refill → Sliding windows → Atomic counters | Maintain one allowance across two servers and distinguish deliberate refusals from errors |
| [Notification System](../src/app/playground/notifications/learning.ts) · 5 | Acceptance → Queue lifecycle → Buffering → Consumer capacity → Retries and idempotency | Prove delivery by the deadline and avoid duplicate effects |
| [Web Crawler](../src/app/playground/web-crawler/learning.ts) · 4 | Link discovery → Host scheduling → Deduplication → Retry ownership | Separate discovery from downloads, respect host pacing and recover a failed job |

The [beginner path](../src/components/learning/path.ts) supplies 25 missions. URL Shortener also offers two optional primers. Sandbox allows free exploration. Each lab has one separately scored [Challenge](product-guide.md#challenge). Primers and Challenge attempts are outside the 25-mission count.

## Beyond the study

[Chat Application and News Feed](../src/components/learning/intermediate.ts) have four missions each. Their progress is separate. Prototype pages, briefs and earlier interactive labs are available under **Outside the beginner beta**. See [navigation](navigation.md) for links and bookmark behavior.

The [231-topic audit](curriculum-audit.csv) records the older taxonomy. Use the [validation decision](README.md) to decide what comes after the beginner cohort.
