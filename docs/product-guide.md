# SysForge product guide

SysForge is a browser-based simulator. Use it to answer a question about a design, change one thing, then test whether the observed result matches your prediction. The examples use synthetic traffic and illustrative costs. No cloud account, real notification delivery or external crawling is involved.

[Release scope](README.md) · [All routes](navigation.md) · [Learn](#learn) · [Build](#build) · [Challenge](#challenge) · [Saving and returning](#saving-and-returning)

## Choosing a lab

[Practice labs](http://localhost:3000/practice) shows the total number of beginner labs, missions and completed missions. Each lab has a separate progress bar and mission count. Guided Build names new components by role and numbers duplicates within each role, such as App and App 2. Scenario-specific names stay in place. **Start** begins the course. **Continue** opens the first unfinished mission, even if you tried a later one. **Review** appears once all missions are complete. If the last saved workspace differs from the main action, open **View missions** and select **Saved workspace** to return to it.

Choose **View missions** on a card. Opening another card closes the previous list.

- **Guided missions** pairs each numbered task with a concept. Done marks earned credit. Up next highlights the first remaining task. Pick any row to explore out of order.
- **Practice independently** offers Sandbox and the beginner lab's Challenge.
- **Optional resources** groups primers, related concepts and design briefs where available. The two URL Shortener primers have their own checkmarks.

## Homepage demo

Increase traffic from 800 to 1,200 clicks per second. After five simulated seconds, compare the queue and reply rate. Upgrade the database or the app and see which change clears the backlog. Reset to try the other order.

The optional 30-second narrated tour leaves the demo intact. The demo is separate from saved progress. Choose **Start Lab 1 — Build your own URL shortener** to start the first Guided Build mission.

## First working system

1. Choose **Start your first lab** on [Home](http://localhost:3000/), or open **Wire a service** under URL Shortener in [Labs](http://localhost:3000/practice). Returning learners can resume a draft. Layouts persist in this browser, but simulated records reset on reload.
2. Add the traffic generator and application server. Use **Connect** or drag the green output to the blue input. Add the database and connect the app to it. The prompts follow the components and wires on the canvas.
3. Select **Next · Create and open**. Keep the concert address or enter your own. Choose **Create link** and watch the database save the mapping (201). Choose **Open link** to follow the redirect (302). Replay either request before moving on.
4. In **Find the limit**, predict which component will struggle. Choose **Run at 1,200 requests/s** on the basic path. When traffic pauses, select the growing queue, change one capacity and run again to verify recovery.
5. Use **Workspace mode** in the header to switch between Guided Build, Sandbox and Challenge. Switching modes keeps the layout and pauses the run. **More tools** in Guided Build opens the full controls, including the storage inspector, Starter, Save and Load. Save before replacing a design.

### URL Shortener missions 4–9

The guided action below the canvas follows the current wiring and live records. You can drag a suggested component or use its add button, then wire it manually or use **Connect**. On narrow screens, use **Arrange** to group four or more nodes into rows. **Undo arrange** restores their positions without changing live records or connections. On a fresh visit the guide may ask you to rebuild a missing connection or create a record before continuing.

| Mission | What to try | What proves it worked |
| --- | --- | --- |
| Reuse a read | Add a cache and connect it to the app. Keep the database connected. Open one code twice. | The first read fills the cache. The next hits it. Compare the two simulated times. |
| Change venue | Update the destination and invalidate the cached copy. Open the same code. | A database lookup returns the new destination. |
| Share traffic | Route visitors through a load balancer and connect two apps to the same database. | Different apps serve the same link. |
| Lose a server | Take one of those apps offline and open the link again. | The other app responds successfully. |
| Share database reads | Bring the app back online, bypass the cache and add a read replica. | Two database copies answer the same lookup with the same value. |
| Divide the links | Split the database into shards and open codes with different owners. | Separate shards answer the two lookups. |

**Sandbox** exposes traffic and editing controls. Hide the component palette for more room, and select a node to open its inspector. **Challenge** shows the fixed workload, targets and budget. **Test my design** uses a separate test run. Return to Guided Build to continue the saved mission.

## Learn

Use [Roadmap](http://localhost:3000/roadmap) to explore individual mechanisms. Each live page focuses on one decision. **Apply in a lab** opens relevant practice where available. **Review concepts** inside a lab pauses the live run and opens the related experiment without leaving the workspace.

| Experiment | Try this | Look for |
| --- | --- | --- |
| [Networking and request lifecycle](http://localhost:3000/experiments/networking) | Follow /summer, interrupt a step, then try a repeat visit | Which of DNS lookup, connection, encryption or HTTP failed, and what work can be reused |
| [Requests, latency and throughput](http://localhost:3000/experiments/throughput) | Increase requests per second | Completed work per second can flatten while the wait grows |
| [Bottlenecks and capacity](http://localhost:3000/experiments/bottlenecks) | Upgrade the app while the database is saturated | The growing queue identifies the limiting stage |
| [Vertical vs horizontal scaling](http://localhost:3000/experiments/scaling) | Save a larger server and a multi-server design, then try the same failure | Surviving capacity, performance and illustrative monthly cost |
| [Load balancing](http://localhost:3000/experiments/load-balancing) | Compare round robin, least connections and weighted routing with uneven servers | Equal request counts can still produce unequal waits |
| [Caching](http://localhost:3000/experiments/caching) | Open twice, change the destination and expire the old copy | Hits skip a lookup. A cached value can be stale until expiry or invalidation |
| [Rate limiting and backpressure](http://localhost:3000/experiments/backpressure) | Replay a burst under each policy | Distinguish rejected work, queued requests, completed replies and work held by the sender |
| [Database indexing](http://localhost:3000/experiments/indexing) | Find a late or missing key with and without an index, then insert | Lookup comparisons saved and extra index maintenance |
| [Replication](http://localhost:3000/experiments/replication) | Update the primary and read a delayed copy | Additional read capacity and temporary disagreement |
| [Sharding](http://localhost:3000/experiments/sharding) | Change the partition key, then send most reads to one link | Balanced records can still produce a hot shard |

The remaining ten roadmap entries describe future standalone experiments. A mechanism can already appear inside a lab. For example Notifications has workers even though the standalone queues experiment is planned.

## Build

All five beginner labs use the same **Workspace mode** and **Mission** selectors. URL Shortener starts with a blank design and guides you through wiring. In the other four labs, choose **Load starter** on an empty canvas or open **More tools** to build by hand. Select a component to inspect it. Use the bottom bar to run traffic or open the lab’s request panel. Switching scenarios clears live data. Expand the reset note to see which layouts carry over.

### How mission credit works

Only the active Guided Build mission earns new credit. Loading Starter, opening a saved design, running background traffic or experimenting in Sandbox and Challenge cannot complete a guided mission on their own. Previously earned credit stays in this browser.

- **Wiring and requests** require an action on the active mission. Complete a connection, or identify the destination store on an already wired URL Shortener. Request missions check actual request outcomes.
- **Timed experiments** allow baseline runs. For credit, predict before starting a fresh run, meet the simulation target and interpret the measured result. A wrong prediction is fine. If you ran a baseline first, choose a prediction and use Run again. Queue lifecycle also accepts a manual publish and receipt after a prediction.
- **Rate Limiter and Web Crawler** ask for a prediction and a design choice. Choose a client limit, bucket size, starting page, host gap or attempt budget in the mission card. Run the simulation, inspect the measured outcome and explain it. A later choice requires a fresh run. Clock and sliding windows use the same traffic. In Link discovery the seed determines which pages can be reached. Atomic counters and Deduplication require a failing run before verified repair. If a restored design already works, save it and use Starter or edit its connections to reproduce the fault.
- **URL Shortener** checks whether a wire finishes the route. An unrelated connection on a ready layout earns no credit. Changing missions clears temporary request evidence while retaining stored links and earned credit.
- **Diagnosis** missions retain their prediction, evidence, diagnosis and recovery requirements. An attempt is temporary. Changing mode or replacing a design can start a new attempt.

### Guided experiments across the five labs

- **URL Shortener** lets you update only the database or invalidate the cached address too. Reopen the link to see what a visitor gets. If it is stale, remove the cached copy and verify the next lookup. Choose which app to take offline, and compare a read replica with dividing records into shards. The measured request paths determine credit.
- **Pastebin** asks you to compare a paste you can reopen with a failed oversized write. Select the store that rejected the write on the canvas. For Shared deadlines, compare a warm read with the same ID after expiry. Identify the temporary store that served the earlier hit.
- **Rate Limiter and Web Crawler** retain the last measured result when you try another setting in the same mission. Compare approvals and peak traffic, or reachable pages, spacing and retries. The Decisions and Crawl monitor panels show individual events.
- **Notification System** asks you to locate the actual inbox write after publishing. Acceptance only proves storage. In Buffering choose the queue size, compare the peak and unfinished work and explain what buffering changes. Consumer capacity requires observing the backlog before verifying recovery.

In Notification System mission 5, predict what happens after a lost confirmation. Run with no recipient check and follow one notification into the inbox twice. Use **Back** and **Step** to inspect the lost reply. On the recipient, select **Attempt ID** or **Notification ID** and choose **Run again**. Attempt IDs change on retry. A stable notification ID lets the recipient acknowledge a repeat without adding another copy. The starter campaign produces 12 extra copies without protection and zero with a stable key. Both guided runs have 12,000 confirmations. The first produces 12,012 inbox copies, the protected run 12,000. The worker stays online. For a combined test with an outage, temporary errors and permanent failures, switch to **Sandbox** and choose **Worker failure**.

Credit requires an observed duplicate in a timed run without a check, a successful protected run, and an explanation. Sandbox and manual messages are for exploration. The recipient models an atomic inbox write and key record shared by workers for one run. It does not model persistence across recipient restarts or key expiration.

**Guided Build** shows a mission, its goal, short concept explanations and hints. Selected missions ask for a prediction before Run becomes available. Observe the first result, diagnose on the canvas or use the alternative answer, repair the design, then meet the recovery condition. Opening a mission or guessing correctly does not prove recovery.

**Sandbox** exposes the lab's available components, workload and experiment controls. It is the place to create failures and explore alternative designs. Some labs have several scenarios with different components. Read the scenario note before switching because it can reset live work.

### Canvas and inspector

- Drag or tap a component to add an instance. The information button opens its component guide. Each instance has its own settings and metrics.
- Select a node to configure it and press **Apply**. Capacity is work per second, delay is simulated service time, and the queue limit bounds waiting. In Challenge, less common settings are under **Advanced settings**. The URL database also has **Replication and sharding**.
- Select a source and use **Connect to**. To replace a single destination, remove the old wire with **×** first. A rejected connection leaves the old one in place. Multiple application servers can be reached through a load balancer.
- **Run** generates traffic. Pause to inspect it. **Take offline** and **Bring online** affect the running simulation where available. **Reset run** keeps the layout and restarts the model. **Starter**, **Blank** and **Load** replace the run. Save before experimenting with a replacement.
- The bottom controls open the task-specific console, **Metrics**, **Compare** and **Estimate** where available. Collapse the drawer to see more canvas. In Sandbox look for **Experiments** and, in URL Shortener, **Resilience**.

### Component reference

| Component | Main decision | Evidence |
| --- | --- | --- |
| Traffic generator | Choose demand or use a preset | Offered requests per second and workload pattern |
| Load balancer | Connect app instances | Traffic distribution and healthy paths |
| Application server | Increase capacity or add another app | Waiting, throughput and downstream demand |
| Cache | Tune entries and time to live (TTL) | Hits, misses, evictions and remaining lifetime |
| Database | Store records, share reads, partition or track claims | Contents, queues and, for paired stores, role and copy lag |
| Object storage | Separate large bodies from references | Bytes used, transfer time and failed reads |
| Rate limiter | Configure client allowance, window or burst | Allowed, intentional 429s and busiest rolling second |
| Message queue | Set buffer, attempt limit and retry delay | Ready, leased, retrying and dead-letter jobs |
| Worker | Change service capacity or add consumers | Effective rate, in-flight work and finished jobs |
| Scheduler | Space starts for each host | Starts too close together and completion time |

### Five beginner labs

**[URL Shortener](http://localhost:3000/playground/url-shortener?mission=wire) · 9 missions.** Wire a service, create and open, find the limit, reuse a read, change venue, share traffic, lose a server, share database reads and divide the links.

- Requests lets you create, open, update and delete simulated short links. Step forward or backward through a recorded path. Replay shows storage at that step. It does not execute the operation again. Failed requests return to the client with a status and explanation.
- Expand **Manage link** to change the destination, invalidate caches or delete the code. New databases start empty. Starter includes sample data. A previously generated code can outlive its stored record. Click each database or cache to check which records it still holds. The short domain is simulated.
- Updates default to a database write followed by invalidating cached copies. Compare database only, refreshing connected caches or waiting for expiry. Invalidation leaves the database intact. Deleting the short URL removes the mapping.
- Start with default traffic, mixed writes or one-use tickets. Custom traffic controls demand, read share, steady load, recurring spikes or growth. A selected hot link receives 80% of reads when multiple keys are available. Empty stores begin with writes.
- A read replica copies the primary with configurable delay. Alternate reads or choose primary-only reads. Advance the copy clock to compare answers. Two writable shards assign each code to one owner. Both databases need the same app connections. Drain pending work before reorganizing stores.
- **Resilience** tests a selected server outage, cache restart or database slowdown during seconds 10–15 of a 30-second run. It copies the selected workload, configuration and learner or sample records into an isolated test with cold caches. Compare baseline, incident and recovery.

**[Pastebin](http://localhost:3000/playground/pastebin?mission=Save) · 3 missions.** Storage budgets, metadata and objects, shared deadlines. Use **Paste editor** to compare a 100 B note with a 50 MiB dump. A 16 MiB database cannot hold the dump. After separating stores, the index keeps the object key and size, while files holds the body. A 507 indicates insufficient space. A 503 may indicate a missing storage path. Check both stores and verify cache expiry. Sizes are modeled without allocating the full payload.

**[Rate Limiter](http://localhost:3000/playground/rate-limiter?mission=Fixed) · 4 missions.** Clock boundaries, token refill, sliding windows and atomic counters. In **Decisions**, compare allowance over time. A 429 is intentional. Two independent counters can each admit a full allowance. In the guided shared-counter task the target is 30 admitted, 30 limited, peak 10/s. Challenge uses a different target.

**[Notification System](http://localhost:3000/playground/notifications?mission=Intake) · 5 missions.** Acceptance, queue lifecycle, buffering, consumer capacity, retries and idempotency. Start with inbox intake, then use **Messages** to compare publishing and actual delivery. Waiting jobs exclude some work already claimed by a worker. Unfinished includes work in progress. Check the recipient inbox, retry attempts and dead letters. Consumer capacity uses 25% worker speed. The Challenge uses 50%.

**[Web Crawler](http://localhost:3000/playground/web-crawler?mission=Discover) · 4 missions.** Link discovery, host scheduling, deduplication and retry ownership. Use **Crawl monitor** to select a URL and trace repeated visits. A shared seen store prevents duplicate scheduling. A claim does not prove a successful download. The queue controls whether a failed fetch gets another try. Sites are simulated. **Trace this page** filters the log to an observed repeat or skipped discovery. **Show all** restores the log.

### Comparing and sizing

**Metrics.** Compare offered and completed work over the same interval. Throughput describes completions per second. Latency describes elapsed time per request. p95 is the time within which 95% of measured successful requests finished. Always inspect pending and failed work too. A queue or crawler acknowledgement can precede completion of the actual job.

**Compare.** Pause, save a baseline, change one component and choose Compare designs. Both runs use baseline generator rates and fresh stores. Scheduled scenarios use their test window. Other comparisons run for five simulated seconds. Inspect completed work, backlog, failures and cost when shown. The comparison leaves the live run alone.

**Estimate.** Predict app count, check the calculation and change one assumption. For URL Shortener, multiply daily creations by one plus opens per link, divide by 86,400 and multiply by the peak factor. Divide by per-server capacity times target utilization as a fraction, then round up. This estimates the app tier. Applying a supported peak changes total traffic while retaining the workload mix. Pause first and use one generator. The 20,000/s application limit does not cap the calculation. With the default assumptions, doubling daily link creation from 10 to 20 million raises the estimate from 16 to 32 servers and puts the calculated peak above that limit.

**Cost.** In URL Shortener, open Cost to inspect the breakdown or set an optional budget. It applies to comparisons and new resilience tests. A generator is free. Each other provisioned node costs at least one unit, scaling proportionally above its default capacity. Idle and offline nodes still count. These practice units exclude storage size and runtime. Pastebin storage credits and the scaling experiment's monthly estimates are separate models.

## Challenge

On [Labs](http://localhost:3000/practice), select **View missions → Practice independently → Challenge** or select the third mode in a beginner playground. Use one traffic generator. **Test my design** runs an isolated, fixed workload against the applied design with fresh data and online nodes. Watch the active paths, then inspect the reported component. Change one thing and **Retest design**. **Test details** contains goals, a hint after failure and the previous attempt when available. The fixed budget applies even if the Sandbox budget differs.

| Direct entry | Workload and pass conditions | Budget |
| --- | --- | --- |
| [URL Shortener](http://localhost:3000/playground/url-shortener?mode=sandbox&challenge=viral) | 40,000 requests in 30 s. 500 → 3,000 → 500/s, 95% reads. At least 99.9% successful, p95 ≤ 200 ms | 5 |
| [Pastebin](http://localhost:3000/playground/pastebin?mode=sandbox&challenge=popular) | 3,700 opens with a four-second 800/s spike and one second to drain. At least 99% successful, p95 ≤ 150 ms | 4 |
| [Rate Limiter](http://localhost:3000/playground/rate-limiter?mode=sandbox&challenge=protect) | Two active servers, one shared rolling counter. Allow 24 of 60, limit 36, peak ≤ 8/s, no errors or pending requests | 5 |
| [Notifications](http://localhost:3000/playground/notifications?mode=sandbox&challenge=sale) | Deliver 21,000 messages by 14 s, including a 10,000/s burst with half-speed workers. No lost or unfinished messages | 12 |
| [Web Crawler](http://localhost:3000/playground/web-crawler?mode=sandbox&challenge=crawl) | Six pages in 6 s, ≥ 500 ms between starts per host. Skip duplicates, recover the timeout and leave no failed or unfinished jobs | 6 |

## Saving and returning

| Item | What survives |
| --- | --- |
| Earned missions | Browser-local progress. Continue opens the first unfinished mission. View missions also lists a saved workspace when it differs from the main action |
| Draft | Applied wiring, positions and settings. Open a saved workspace from Labs under View missions. URL Shortener shares its canvas across modes. The other four beginner challenges have separate layouts. Scenario changes may reset live data |
| Manual Save | A separate layout copy for that workspace. Load starts fresh. It does not recreate live traffic or stored messages |
| Comparison baseline | Stored for its workload. A test report is separate from a saved layout |
| Runtime state | Expect live links, paste bodies, queues, replay position and challenge results to reset on reload. Do not use the playground as durable storage |

The roadmap offers **Continue learning** once you have a nonempty beginner draft. **Replay** means the mission is already credited and the new attempt can start with a fresh prediction.

Use the same browser profile, host and port to return. Private browsing, cleared site data or blocked local storage can remove or prevent saved work. Use example data only. A different browser profile or port has its own progress.

## Validation build adjustments

- In URL Shortener, Find the limit shows total system cost beside the capacity input and after recovery. The comparison changes only the diagnosed component's capacity. Units represent relative capacity, not currency. Use Sandbox Compare for different architectures.
- In Rate Limiter, select an application server and change Request counter in the inspector. This replaces one wire without deleting either node. Disconnect remains available. Rerun and compare the counters used by both servers.
- In Pastebin, the editor shows the latest HTTP result. The toolbar keeps the failure total since reset. After a successful manual request, earlier failures are labeled separately. Resetting a run clears its counters.

## URL Shortener guided milestones (F4)

The opening task connects concert fans clicking /summer to the traffic generator. The Labs list and Guided Build picker group the same nine missions into Build the link (1–3), Speed up redirects (4–6), and Handle failures and scale storage (7–9). Each count uses saved mission credit. On narrow screens only the active group displays its full title.

The final challenge is a separate test. Choose Challenge in the workspace menu or continue from the last mission. Traffic peaks at 3,000 requests/s for ten seconds, with a five-unit infrastructure budget. The guided server outage is a different exercise. The three groups do not lock missions or award extra credit.
