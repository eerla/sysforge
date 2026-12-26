# SysForge

Start with the [20-concept roadmap](docs/layer-a-curriculum.md). Before contributing a concept, read the [experiment design and implementation guide](docs/layer-a-build-guide.md). These documents take precedence over older concept lists for Layer A.

Interactive visual System Design Labs covering **Traditional & Staff-Level Distributed Systems**, **Data Engineering**, and **AI / Vector DBs / RAG**.

100% client-side simulations (zero cloud compute or paid API keys required to run).

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Architecture playgrounds

All five playgrounds include Guided Build and Sandbox. Switch modes without resetting the active simulation. Use the book button for a short concept and Get a hint for progressive help. Starter replaces the current run. The homepage tracks completed missions in this browser, separately from the original lab scores. Continue opens the first unfinished mission in the most recently advanced incomplete challenge. Scenario changes start a fresh simulation. URL Shortener can restore a wiring checkpoint on resume. Manual Save remains independent. Neither saves links or message contents.

**Estimate capacity** converts daily requests and additional reads into average and peak rates. Guess the server count and check it against your utilization target. Applying a peak changes only the total rate of one generator on an untimed workload, leaving the request mix unchanged.

**Compare architecture** saves a layout baseline per workload in local storage. Change the architecture, then run both layouts from empty stores at the baseline generator rates in generator order. Timed workloads use their scenario schedule. Other tests run for five simulated seconds. Queue acknowledgements and completed jobs are separate metrics. Results are illustrative model outputs. Comparisons neither modify the live simulation nor earn mission credit.

Pastebin models file sizes without allocating large files. The database holds 16 MiB, object storage holds 512 MiB and cache holds 256 MiB. Transfers add per-operation latency and can overlap. Storage credits are illustrative, with no shared bandwidth or real cloud billing.

- [Web Crawler](http://localhost:3000/playground/web-crawler) — discover links across two simulated hosts, pace worker starts, claim URLs in a shared database and recover from timeouts. No external requests are made.
- [Pastebin](http://localhost:3000/playground/pastebin) — save text under unique IDs, separate metadata from object storage and verify that cached copies expire on time.
- [Rate Limiter](http://localhost:3000/playground/rate-limiter) — replay the same bursts through fixed windows, token buckets and sliding windows. Connect two servers to a shared counter and compare HTTP 429 responses with service errors. All checks run locally.

- [URL Shortener](http://localhost:3000/playground/url-shortener) — start in Guided Build for seven missions from request routing to failover. Requests opens the link console. Switch to Sandbox for all components, experiments and resilience tests on the same live graph. Live checks reset with the run. Earned milestones persist separately.
- [Notification System](http://localhost:3000/playground/notifications) — choose Starter and publish a message in Simple intake. Continue with Asynchronous delivery, Traffic spike, Slow workers and Worker failure. Open the Experiment guide for the selected scenario.

Run the simulator regression suite with Node 24 using `node --test src/lib/shortLinks.test.mjs src/simulation/*.test.mjs`.

## What's Included in v0.1

- **Complete 14-Track Roadmap + 15 Applied Case Studies** (`src/content/catalog.ts`)
- **Shared Lab Shell** (`src/components/LabShell.tsx`): Visual Primer · Interactive Lab · Trade-off Quiz + `localStorage` progress tracking
- **6 Flagship Live Interactive Labs:**
  1. `rag-hybrid-search` — Enterprise Multi-Tenant RAG (BM25 + Vector Hybrid RRF, Reranking, Semantic Cache, ACL Pre-Filtering)
  2. `consistent-hashing` — Interactive SVG Hash Ring (Vnodes vs. Naive Modulo Remapping)
  3. `watermarks-windowing` — Event-Time vs. Processing-Time Streams, Watermark Lag & Allowed Lateness
  4. `url-shortener` — Draggable `@xyflow/react` Architecture Canvas + Back-of-the-Envelope Estimator
  5. `rate-limiter` — Fixed Window 2× Boundary Bug vs. Token Bucket vs. Sliding Window Log + Atomic Redis Lua
  6. `llm-latency-cost` — TTFT/TPOT Latency, H100 KV-Cache VRAM Sizing, Prompt Caching & Model Routing

## Adding a New Lab

1. Add lab metadata (`primerCards`, `whenNotToUse`, `quiz`) to `src/content/labs.ts`.
2. Build or reuse an engine component under `src/components/labs/`.
3. Register its slug in `LIVE_LAB_SLUGS` (`src/content/catalog.ts`) and `LabDispatcher.tsx`.
