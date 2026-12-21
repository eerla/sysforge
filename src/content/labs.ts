import type { LabMetadata } from "@/types/lab";

export const LAB_METADATA: Record<string, LabMetadata> = {
  "rag-hybrid-search": {
    slug: "rag-hybrid-search",
    title: "Enterprise Multi-Tenant RAG Lab",
    subtitle:
      "Tune chunking, BM25 + dense vector hybrid search, cross-encoder reranking, semantic caching, and ACL pre-filtering — watch recall, p99 latency, cost, and data leaks react live.",
    trackLabel: "Track 13 · AI & RAG",
    engineLabel: "DATA + FLOW Engine",
    estimatedMinutes: 8,
    free: true,
    primerCards: [
      {
        label: "Recall Trap",
        title: "Dense vectors miss exact IDs & codes",
        body: "Queries containing ERR-4029 or SKU-884A fail with embeddings alone. Hybrid search (BM25 + dense vectors fused with Reciprocal Rank Fusion) recovers exact lexical hits while preserving semantic recall.",
        tone: "info",
      },
      {
        label: "Latency vs. Precision",
        title: "Rerankers are accurate — and slow",
        body: "A cross-encoder jointly scores query + chunk, lifting precision dramatically at the cost of 80–250ms tail latency. Pair it with tenant-scoped semantic caching to slash blended latency and token spend.",
        tone: "warn",
      },
      {
        label: "Security Trap",
        title: "Post-filtering leaks or starves context",
        body: "Fetching top-K globally and dropping unauthorized chunks afterward returns empty context (or leaks secrets if any path forgets the check). Push ACL filters inside the index query via pre-filtering.",
        tone: "danger",
      },
    ],
    whenNotToUse:
      "Avoid RAG when the entire corpus is small and static (fits cleanly in prompt caching) or when questions require exact SQL aggregations across millions of rows.",
    quiz: [
      {
        question:
          "Users complain that exact error codes (e.g., ERR-4029) return irrelevant docs while conceptual questions work great. Cleanest fix?",
        options: [
          "Increase chunk size from 512 to 4,096 tokens",
          "Switch to Hybrid Search (BM25 + dense vector) fused with Reciprocal Rank Fusion",
          "Raise HNSW efSearch to 1,000",
          "Remove the embedding model completely",
        ],
        answerIndex: 1,
        explanation:
          "Exact identifiers carry weak semantic signal in dense embeddings. Fusing BM25 lexical matching with dense vectors via RRF captures both exact tokens and conceptual similarity.",
      },
      {
        question:
          "With post-filtering ACLs and top_k=2, both top hits for an intern's query are HR-only memos. What happens?",
        options: [
          "The vector DB automatically backfills public docs",
          "Zero usable chunks remain, producing an empty or hallucinated response",
          "Latency cuts in half because no tokens are generated",
          "BM25 bypasses the ACL automatically",
        ],
        answerIndex: 1,
        explanation:
          "Post-filtering strips unauthorized rows *after* top-K selection, starving the context window. Always enforce ACL predicates as a pre-filter inside the retrieval query.",
      },
      {
        question:
          "Adding a cross-encoder reranker raised p99 latency from 340ms to 520ms. Biggest win for repetitive support traffic?",
        options: [
          "Double the vector DB shard count",
          "Disable TLS between internal services",
          "Add tenant-scoped semantic caching in front of retrieval & reranking",
          "Switch from cosine similarity to dot product",
        ],
        answerIndex: 2,
        explanation:
          "Semantic cache hits return in ~15ms, skipping embedding, search, reranking, and LLM generation entirely. Always scope cache keys by tenant and role to prevent cross-tenant leaks.",
      },
      {
        question:
          "When is Postgres + pgvector usually better than a dedicated distributed vector database?",
        options: [
          "500M+ vectors at 10,000 QPS",
          "Under ~5–10M vectors when transactional consistency, ACL joins, and zero sync pipelines matter",
          "Whenever you want to skip backups",
          "Only for image generation workloads",
        ],
        answerIndex: 1,
        explanation:
          "Co-locating embeddings with relational ACL/business rows eliminates CDC lag and cuts operational burden — classic Staff-level simplicity until scale justifies a dedicated cluster.",
      },
    ],
  },

  "consistent-hashing": {
    slug: "consistent-hashing",
    title: "Consistent Hashing Ring Lab",
    subtitle:
      "Add/remove storage shards, dial virtual nodes (vnodes), and compare key redistribution against naive modulo hashing (hash(k) % N).",
    trackLabel: "Track 3 · Databases & Storage",
    engineLabel: "DATA Engine",
    estimatedMinutes: 6,
    free: true,
    primerCards: [
      {
        label: "Modulo Problem",
        title: "Adding 1 shard breaks almost every key",
        body: "With hash(key) % N, going from 4 to 5 nodes remaps ~80% of all keys simultaneously — triggering massive cache misses and DB overload during autoscaling or failover.",
        tone: "danger",
      },
      {
        label: "Hash Ring",
        title: "Only ~K / N keys move on node change",
        body: "Both nodes and keys map onto a 0–360° ring. Each key walks clockwise to the first node. Adding or removing a node affects only the neighboring slice of keys.",
        tone: "success",
      },
      {
        label: "Virtual Nodes",
        title: "Vnodes kill hot-partition skew",
        body: "With just 1 token per physical server, random spacing leaves one shard with 3× the load. Placing 20–150 virtual nodes per server smooths variance dramatically.",
        tone: "info",
      },
    ],
    whenNotToUse:
      "Skip consistent hashing when your shard count is fixed inside a single host, or when a single celebrity hot key (not uneven range spacing) drives all traffic — vnodes cannot split a single key.",
    quiz: [
      {
        question:
          "You scale a naive modulo-hashed Redis cluster from 4 nodes to 5 nodes. Roughly what fraction of keys remap?",
        options: ["~20%", "~50%", "~80%", "0%"],
        answerIndex: 2,
        explanation:
          "Changing the divisor from 4 to 5 alters hash(k) % N for roughly (N-1)/N = 4/5 = 80% of keys, causing a cluster-wide cold cache storm.",
      },
      {
        question: "What problem do virtual nodes (vnodes) primarily solve?",
        options: [
          "Encrypting network traffic between shards",
          "Uneven key distribution / load skew and heterogeneous server capacities",
          "Eliminating write-ahead logging",
          "Preventing duplicate writes during network partitions",
        ],
        answerIndex: 1,
        explanation:
          "Multiple virtual positions per physical node average out random gaps on the ring and let larger machines own proportionally more vnodes.",
      },
      {
        question:
          "A single key ('taylor_swift_timeline') receives 40% of all reads. Will raising vnodes from 50 to 500 fix it?",
        options: [
          "Yes, it spreads that key across 500 nodes",
          "No, a single key always hashes to one owner on the ring — use read replicas, key salting, or L1 caching",
          "Yes, once key count exceeds 1M",
          "Only if using SHA-1 instead of MurmurHash",
        ],
        answerIndex: 1,
        explanation:
          "Consistent hashing balances *key counts* across shards, not a single ultra-hot key. Hot keys require L1 caching, replication, or key splitting (salting).",
      },
    ],
  },

  "watermarks-windowing": {
    slug: "watermarks-windowing",
    title: "Watermarks & Late Data Lab",
    subtitle:
      "Simulate real-time event streams with out-of-order arrivals. Compare Event Time vs. Processing Time, tune watermark delay & allowed lateness, and inspect dropped vs. updated windows.",
    trackLabel: "Track 12 · Data Engineering",
    engineLabel: "STEP Engine",
    estimatedMinutes: 7,
    free: true,
    primerCards: [
      {
        label: "Two Clocks",
        title: "Event Time ≠ Processing Time",
        body: "Mobile apps go offline and flush events minutes later. Grouping by processing time silently puts yesterday's purchases into today's revenue window.",
        tone: "info",
      },
      {
        label: "Watermarks",
        title: "A heuristic promise of completeness",
        body: "Watermark(t) says: 'we believe no more events with event time < t will arrive.' Too tight drops valid late data; too loose inflates latency and window state memory.",
        tone: "warn",
      },
      {
        label: "Allowed Lateness",
        title: "Grace window for stragglers",
        body: "After the watermark fires, allowed lateness keeps state briefly to emit correction updates — or route ultra-late records to a side-output DLQ for batch backfill.",
        tone: "success",
      },
    ],
    whenNotToUse:
      "If stakeholders only need daily totals and can wait for an overnight batch job, full event-time streaming with watermarks adds operational complexity you don't need.",
    quiz: [
      {
        question:
          "You tighten watermark delay from 10s to 1s on a flaky mobile clickstream pipeline. What is the immediate trade-off?",
        options: [
          "Higher accuracy and lower memory",
          "Lower emission latency, but more late events get dropped or trigger retractions",
          "Zero change to output correctness",
          "Automatic switch from tumbling to session windows",
        ],
        answerIndex: 1,
        explanation:
          "Smaller watermark lag closes windows faster (lower latency and less state), but out-of-order mobile events miss the cutoff and are dropped or need side-output handling.",
      },
      {
        question:
          "A stream processor emits an updated window result when a late event arrives inside allowed lateness. What must downstream sinks support?",
        options: [
          "Append-only CSV files",
          "Idempotent upserts keyed by window ID (or retractions) so totals aren't double-counted",
          "Single-threaded consumers only",
          "Disabling checkpointing",
        ],
        answerIndex: 1,
        explanation:
          "Late updates re-emit aggregates for an already-fired window. Without idempotent upserts or retraction semantics, dashboards double-count revenue.",
      },
      {
        question:
          "Which window type naturally groups a user's bursts of activity separated by 30 minutes of inactivity?",
        options: [
          "Fixed / Tumbling window",
          "Sliding / Hopping window",
          "Session window",
          "Global unkeyed window",
        ],
        answerIndex: 2,
        explanation:
          "Session windows dynamically expand while events keep arriving and close after a configured inactivity gap.",
      },
    ],
  },

  "rate-limiter": {
    slug: "rate-limiter",
    title: "Distributed Rate Limiter Lab",
    subtitle:
      "Compare Token Bucket vs. Fixed Window vs. Sliding Window Log under sudden traffic bursts. Watch the 2× boundary spike bug, Redis round-trip cost, and solve the abuse-protection SLO.",
    trackLabel: "Track 2 · Networking / Case Study #2",
    engineLabel: "FLOW Engine",
    estimatedMinutes: 7,
    free: false,
    primerCards: [
      {
        label: "Boundary Bug",
        title: "Fixed windows allow 2× bursts",
        body: "With a 10 req/min fixed window, a client can send 10 requests at 00:59 and 10 more at 01:00 — pushing 20 requests in 2 seconds straight into your backend.",
        tone: "danger",
      },
      {
        label: "Token Bucket",
        title: "Controlled bursts + tiny memory",
        body: "Tokens refill continuously up to bucket capacity. Stores just two numbers per client (tokens, last_refill), tolerates legitimate UI bursts, and smooths sustained load.",
        tone: "success",
      },
      {
        label: "Distributed Races",
        title: "Read-then-write fails without atomicity",
        body: "Two API gateways reading remaining=1 from Redis simultaneously both allow the request. Use Lua scripts or atomic Redis ops — or trade slight inaccuracy for local batching.",
        tone: "warn",
      },
    ],
    whenNotToUse:
      "Avoid putting a synchronous remote Redis lookup on every static asset request — push coarse edge rate limiting to your CDN/WAF and keep fine-grained limits for costly APIs.",
    quiz: [
      {
        question:
          "A client sends 100 requests at 12:00:59 and 100 more at 12:01:01 against a 100 req/min limit. Why did all 200 pass?",
        options: [
          "Redis evicted the key automatically",
          "Fixed Window counter reset at the minute boundary, allowing a 2× burst",
          "Token Bucket refill rate was infinite",
          "HTTP/2 bypassed the API gateway",
        ],
        answerIndex: 1,
        explanation:
          "Fixed windows suffer from the boundary spike problem. Sliding Window Counter or Token Bucket eliminates the hard reset cliff.",
      },
      {
        question:
          "Why is a Redis Lua script commonly used in distributed rate limiters?",
        options: [
          "To encrypt client IP addresses",
          "To make read-refill-check-decrement atomic and eliminate race conditions in a single RTT",
          "To compress request payloads",
          "To replace load balancers",
        ],
        answerIndex: 1,
        explanation:
          "Redis executes Lua scripts atomically without interleaving other commands, preventing concurrent gateways from over-admitting requests.",
      },
      {
        question:
          "What should happen if the rate limiter Redis cluster becomes unreachable during a minor outage (fail-open vs. fail-closed)?",
        options: [
          "Always crash the API gateway",
          "Depends on business risk: fail-open for general read APIs to preserve availability; fail-closed for auth/payment/costly LLM endpoints",
          "Always fail-closed on every endpoint",
          "Retry synchronously 20 times",
        ],
        answerIndex: 1,
        explanation:
          "Classic Staff trade-off: prioritize availability where abuse impact is low, and protect revenue/security/budgets with fail-closed (or local fallback limits) on sensitive routes.",
      },
    ],
  },

  "url-shortener": {
    slug: "url-shortener",
    title: "Design a URL Shortener",
    subtitle:
      "Create a link, survive a viral spike and fix stale redirects.",
    trackLabel: "Case Study #1 · Applied Architecture",
    engineLabel: "Guided simulation",
    estimatedMinutes: 8,
    free: true,
    primerCards: [
      {
        label: "Read-Heavy Skew",
        title: "100:1 reads-to-writes drives every choice",
        body: "Creating a short URL is rare; redirecting is constant. Put hot mappings in Redis/CDN edge cache and return HTTP 302 (if you need click analytics) vs. 301 (max browser caching).",
        tone: "info",
      },
      {
        label: "Key Generation",
        title: "Base62(7 chars) = 3.5 trillion IDs",
        body: "62^7 ≈ 3.52 × 10^12 unique codes. Generate IDs via range-allocated counters (KGS / Snowflake) instead of random retries that trigger collision queries at scale.",
        tone: "success",
      },
      {
        label: "301 vs. 302 Trap",
        title: "301 breaks your click counter",
        body: "HTTP 301 (Moved Permanently) caches forever in browsers, skipping your server — great for latency, terrible if product asks for accurate analytics.",
        tone: "warn",
      },
    ],
    whenNotToUse:
      "Don't over-engineer microservices or Kafka analytics pipelines on day one — a single Postgres table with a Redis cache comfortably serves thousands of redirects/sec.",
    quiz: [
      {
        question:
          "Why does a product team tracking per-link click analytics usually prefer HTTP 302 over HTTP 301?",
        options: [
          "302 uses TLS 1.3 automatically",
          "301 is cached aggressively by browsers, bypassing the server and under-counting clicks",
          "302 shortens the URL string further",
          "301 is unsupported on mobile browsers",
        ],
        answerIndex: 1,
        explanation:
          "HTTP 301 instructs browsers to cache the destination permanently, cutting server load but blinding click analytics.",
      },
      {
        question:
          "How many unique codes can a 7-character Base62 ([0-9a-zA-Z]) short slug represent?",
        options: ["~62 million", "~3.5 billion", "~3.5 trillion", "~62 quadrillion"],
        answerIndex: 2,
        explanation: "62^7 = 3,521,614,606,208 (~3.5 trillion) — enough for 100M new URLs/day for nearly 100 years.",
      },
      {
        question:
          "At 100M new URLs/month (~500 bytes/row including metadata), roughly how much raw DB storage is needed over 5 years?",
        options: ["~3 GB", "~300 GB", "~3 TB", "~300 TB"],
        answerIndex: 2,
        explanation:
          "100M × 12 months × 5 years = 6B rows. 6B × 500 bytes = 3 TB — easily fits in a small sharded or even single high-storage DB before index/replica overhead.",
      },
    ],
  },

  "llm-latency-cost": {
    slug: "llm-latency-cost",
    title: "LLM Serving, TTFT/TPOT & KV-Cache Lab",
    subtitle:
      "Model real production LLM economics: compare prompt size, output tokens, model routing (small vs. frontier), prompt caching, semantic caching, and GPU KV-cache VRAM.",
    trackLabel: "Track 13 · AI Systems / Case Study #12",
    engineLabel: "CALC Engine",
    estimatedMinutes: 7,
    free: false,
    primerCards: [
      {
        label: "Latency Anatomy",
        title: "TTFT (prefill) vs. TPOT (decode)",
        body: "Users judge responsiveness by Time To First Token (TTFT — compute-bound prefill of your prompt). Total time is driven by Time Per Output Token × generated length (memory-bandwidth-bound decode).",
        tone: "info",
      },
      {
        label: "KV-Cache Memory",
        title: "Concurrency eats GPU VRAM fast",
        body: "Every active request keeps Key/Value tensors in HBM proportional to context length × layers × concurrency. Long prompts cap batch size before FLOPs run out.",
        tone: "warn",
      },
      {
        label: "Cost Leverage",
        title: "Model routing beats micro-optimizing prompts",
        body: "Routing 70–85% of easy intents to a fast small model and reserving frontier models for hard queries routinely cuts monthly spend by 50–75% with minimal quality loss.",
        tone: "success",
      },
    ],
    whenNotToUse:
      "Don't self-host open-weights GPUs until steady utilization justifies fixed 24/7 GPU bills — bursty or early-stage traffic is far cheaper on serverless token APIs.",
    quiz: [
      {
        question:
          "Users say your streaming chatbot feels 'frozen for 3 seconds' before text begins, even though words stream fast once started. Which metric is the bottleneck?",
        options: [
          "TPOT (Time Per Output Token)",
          "TTFT (Time To First Token — prompt prefill phase)",
          "Disk IOPS",
          "DNS TTL",
        ],
        answerIndex: 1,
        explanation:
          "Long prompts/RAG context blow up the compute-bound prefill step, stalling the first streamed token (TTFT). Fix with shorter context, prompt caching, or chunked prefill.",
      },
      {
        question:
          "Which optimization typically delivers the single largest cost drop for a mixed-difficulty enterprise AI assistant?",
        options: [
          "Switching JSON keys to single letters",
          "Tiered model routing (small/fast model for simple intents, frontier model for complex ones) + caching",
          "Increasing temperature from 0.2 to 0.9",
          "Using larger embeddings",
        ],
        answerIndex: 1,
        explanation:
          "Most real-world traffic consists of simple classification, FAQ, or extraction turns where a small model is 10–30× cheaper than a frontier model.",
      },
      {
        question:
          "Why does doubling concurrent users with 32k-token prompts quickly OOM a GPU serving an LLM?",
        options: [
          "Model weights double per user",
          "KV-cache VRAM grows linearly with both concurrency and context length",
          "Python GIL runs out of threads",
          "Tokenizer vocab multiplies by batch size",
        ],
        answerIndex: 1,
        explanation:
          "Model weights are shared across requests, but each request's KV-cache is unique and scales linearly with sequence length × active batch size.",
      },
    ],
  },

  "hnsw-vector-db": {
    slug: "hnsw-vector-db",
    title: "HNSW Vector DB & Quantization Lab",
    subtitle:
      "Watch a 2D search query hop through Brute Force vs. IVF vs. multi-layer HNSW graphs. Tune M, efSearch, and FP32/INT8/Binary quantization to balance Recall@K, latency, and RAM.",
    trackLabel: "Track 13 · AI & Vector DBs",
    engineLabel: "DATA Engine",
    estimatedMinutes: 8,
    free: true,
    primerCards: [
      {
        label: "Why Not Brute Force?",
        title: "Flat scan dies past ~1M vectors",
        body: "Computing cosine similarity against every single vector guarantees 100% recall, but scales O(N×D). At 50M vectors of 1536 dims, latency explodes without Approximate Nearest Neighbor (ANN) indexes.",
        tone: "danger",
      },
      {
        label: "HNSW Skip-List Graph",
        title: "Highway top layers, dense bottom layer",
        body: "HNSW builds stacked proximity graphs. Queries take long greedy jumps on sparse upper layers to land in the right neighborhood, then refine with a beam width controlled by efSearch.",
        tone: "info",
      },
      {
        label: "RAM Economics",
        title: "Quantization slashes HBM/RAM by 4–32×",
        body: "10M FP32 1536-dim vectors need ~61 GB just for raw vectors (often 1.5–2× more with HNSW edges). Scalar (INT8) cuts that ~4× and Binary (1-bit) ~32× with a small recall trade-off.",
        tone: "success",
      },
    ],
    whenNotToUse:
      "Skip HNSW for tiny datasets (<50k vectors) or heavily filtered low-selectivity queries where a simple flat scan or Postgres B-tree pre-filter is faster and uses zero extra index RAM.",
    quiz: [
      {
        question:
          "Your HNSW index is already built and serving traffic, and recall@10 dipped from 95% to 84%. Which query-time knob fixes recall without rebuilding the index?",
        options: [
          "Increase M",
          "Increase efSearch (beam width at query time)",
          "Double the embedding dimension",
          "Switch from cosine to L2 distance",
        ],
        answerIndex: 1,
        explanation:
          "efSearch controls how many candidate neighbors HNSW explores during a query. Raising it improves recall immediately at the cost of extra latency — no rebuild required.",
      },
      {
        question:
          "Roughly how much raw RAM do 10M vectors (1536 dimensions, FP32 = 4 bytes/dim) consume BEFORE HNSW graph edge overhead?",
        options: ["~6 GB", "~61 GB", "~610 GB", "~610 MB"],
        answerIndex: 1,
        explanation:
          "10,000,000 × 1,536 × 4 bytes ≈ 61.4 GB. Adding HNSW adjacency lists (M links per node) pushes real RAM significantly higher unless you quantize or offload to disk.",
      },
      {
        question:
          "Why does Binary Quantization (BQ) pair especially well with a fast rescore step on FP32/INT8 vectors?",
        options: [
          "BQ eliminates the need for any storage",
          "Ultra-cheap Hamming distance narrows millions down to ~100 candidates in RAM, then exact rescoring restores high recall",
          "BQ only works on text tokens",
          "Rescoring removes network TLS overhead",
        ],
        answerIndex: 1,
        explanation:
          "Binary codes compress memory 32× and scan blazingly fast using bitwise POPCNT; oversampling and rescoring the top candidates recovers most of the lost precision.",
      },
    ],
  },

  "data-skew-shuffle": {
    slug: "data-skew-shuffle",
    title: "Data Skew & Shuffle Optimization Lab",
    subtitle:
      "Diagnose the classic Spark/BigQuery 99% stuck task. Inject Zipf key skew (NULLs, bot IDs, mega-tenants) and apply key salting, broadcast joins, or partition tuning to crush tail latency.",
    trackLabel: "Track 12 · Data Engineering",
    engineLabel: "DATA + FLOW Engine",
    estimatedMinutes: 7,
    free: true,
    primerCards: [
      {
        label: "The 99% Stuck Job",
        title: "One hot key stalls 199 idle executors",
        body: "Hash partitioning sends every row with the same join/group key to the exact same reducer. If 45% of events have user_id=NULL or a mega-tenant ID, one executor OOMs while the cluster sits idle.",
        tone: "danger",
      },
      {
        label: "Key Salting",
        title: "Split the hot key across S buckets",
        body: "Append a random salt (0..S-1) to hot keys for the first partial aggregation/shuffle, then remove the salt in a tiny second aggregation pass. Turns a 12-minute straggler into seconds.",
        tone: "success",
      },
      {
        label: "Broadcast Join",
        title: "Avoid shuffling the massive fact table",
        body: "When joining a 10B-row fact table with a small 20 MB dimension table, broadcasting the small table to every executor completely eliminates the expensive network shuffle of the big table.",
        tone: "info",
      },
    ],
    whenNotToUse:
      "Avoid salting unconditionally on evenly distributed keys — it adds an extra aggregation stage and duplicates the small side of a join by the salt factor S.",
    quiz: [
      {
        question:
          "A Spark job has 200 tasks: 199 finish in 4 seconds, and task #137 runs for 18 minutes before crashing with OOM. Most likely root cause?",
        options: [
          "Driver disk is full",
          "Severe data skew sending a disproportionate share of a hot key (e.g., NULL or mega-tenant) to one partition",
          "Not enough columns in the SELECT clause",
          "Too much compression on Parquet files",
        ],
        answerIndex: 1,
        explanation:
          "Classic straggler signature: hash shuffling concentrates identical keys on a single task. Inspect partition row counts and check for NULLs, default IDs, or whale tenants.",
      },
      {
        question:
          "When joining a 500 GB events table with a 15 MB countries lookup table, which join strategy eliminates the big table shuffle?",
        options: [
          "Sort-Merge Join with 1,000 partitions",
          "Broadcast Hash Join (replicate the 15 MB table to all executors)",
          "Cross Join",
          "Repartition both tables by timestamp",
        ],
        answerIndex: 1,
        explanation:
          "Broadcasting the tiny dimension table lets every executor join locally in memory with zero network shuffle of the 500 GB fact table.",
      },
      {
        question:
          "After applying key salting (salt=0..7) during a GROUP BY SUM(revenue), what step MUST follow to produce the final correct total per key?",
        options: [
          "Nothing — each salted key is already final",
          "A second lightweight aggregation stripping the salt prefix and summing the partial sums",
          "Drop duplicate rows with DISTINCT",
          "Switch to an outer join",
        ],
        answerIndex: 1,
        explanation:
          "Two-phase aggregation computes partial sums per (key, salt), then collapses all S partial results back into the true single total per key.",
      },
    ],
  },

  "cache-stampede-eviction": {
    slug: "cache-stampede-eviction",
    title: "Cache Stampede & LRU / LFU Eviction Lab",
    subtitle:
      "Step through LRU, LFU, and FIFO cache replacements on real key traces, then simulate a hot-key TTL expiration storm and tame the DB spike using request coalescing (singleflight) and TTL jitter.",
    trackLabel: "Track 5 · Caching Systems",
    engineLabel: "DATA + FLOW Engine",
    estimatedMinutes: 7,
    free: false,
    primerCards: [
      {
        label: "Eviction Trade-off",
        title: "LRU fights recency; LFU fights frequency",
        body: "LRU drops the oldest untouched item (great for shifting hot sets, weak against one-off scan pollution). LFU protects frequently hit items but can cling to stale former favorites without decay.",
        tone: "info",
      },
      {
        label: "Thundering Herd",
        title: "Synchronized TTL expiry kills the DB",
        body: "When a viral key expires (or 10,000 keys share TTL=3600s set at boot), hundreds of concurrent requests miss simultaneously and stampede the primary database — cascading into timeouts.",
        tone: "danger",
      },
      {
        label: "Battle-Tested Fixes",
        title: "Singleflight + TTL jitter + stale-while-revalidate",
        body: "Coalesce concurrent misses so only 1 request hits the DB per key, add ±20% random jitter to TTLs to smooth expiry waves, and serve slightly stale values while refreshing asynchronously.",
        tone: "success",
      },
    ],
    whenNotToUse:
      "Avoid complex async stale-while-revalidate caching for strongly consistent data like account balances, inventory locks, or auth revocation checks.",
    quiz: [
      {
        question:
          "A batch analytics job scans 500,000 cold keys through a Redis cache using LRU, evicting the hot homepage keys. Which policy resists this scan pollution best?",
        options: ["FIFO", "LFU (or TinyLFU / segmented LRU)", "Random eviction", "Disabling TTLs"],
        answerIndex: 1,
        explanation:
          "LFU tracks access frequency, so one-hit scan keys rarely outrank hot keys hit thousands of times per minute.",
      },
      {
        question:
          "1,000 concurrent requests hit an expired popular product key and all 1,000 query Postgres simultaneously. Cleanest fix?",
        options: [
          "Increase Postgres max_connections to 5,000",
          "Request coalescing (singleflight / distributed mutex) so only 1 caller recomputes while others wait or get stale data",
          "Set TTL to 1 second",
          "Switch from Redis to Memcached",
        ],
        answerIndex: 1,
        explanation:
          "Singleflight collapses duplicate in-flight misses for the same key into a single backend query, turning a 1,000× DB spike into 1 query.",
      },
      {
        question:
          "Why do engineers add ±10–20% random jitter to cache TTLs during bulk warming?",
        options: [
          "To compress JSON values",
          "To spread key expirations over time and prevent synchronized expiry waves hitting the DB",
          "To make cache keys alphabetically sorted",
          "To improve TLS handshake speed",
        ],
        answerIndex: 1,
        explanation:
          "Without jitter, keys loaded together expire together — creating periodic synchronized latency spikes against the origin database.",
      },
    ],
  },
};

