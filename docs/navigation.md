# Navigation audit · Frozen beta

**Can a learner reach everything?** All ten live experiments, five beginner labs and five challenges have normal UI entry points. There are also two competing maps, optional content inside disclosures, and working legacy URLs with no current catalog links. A valid URL does not guarantee a learner can discover it.

## Why /practice/path#level-1 still opens

The navbar has [Roadmap](http://localhost:3000/) and [Labs](http://localhost:3000/practice). Both still link to [Your lab path](http://localhost:3000/practice/path). Labs also links to individual levels, and the level label above a playground links back to the topic owning the current mission. Those level numbers can change inside one lab.

| Map | What the number means | Level 1 example |
| --- | --- | --- |
| Home · five levels, 1–5 | A concept group. Select a topic or use the Live experiments list. | Foundations, starting with [Networking](http://localhost:3000/#concept-1) |
| Your lab path · six levels, 0–5 | A group of primer or mission milestones. Links can span different labs. | [Build a backend](http://localhost:3000/practice/path#level-1), with Create and open in URL Shortener and storage in Pastebin. Protect a write and Control access are planned |

The fragment selects a level on one page. It is not a separate lesson. The six-level page has 22 topic positions, 16 available including two primers, and six planned. Level 5 is entirely preview. Progress aggregates all missions assigned to each topic. Its two Level 0 primers, Trace a request and Read the gauges, are easy to miss. The Level 0 short-link entry also uses a special first-journey link. The old curriculum remains an active dependency.

## Finding things through the UI

| Destination | Entry point and behavior |
| --- | --- |
| `/` and `/#concept-1` through `/#concept-20` | Roadmap. Expand a topic for its question, prerequisites, experiment if live and relevant practice. Live experiment links also appear above the map. |
| `/experiments/<slug>` | Ten standalone pages. [Experiment guide and exact links](product-guide.md#learn). An experiment can offer Apply in a lab. Review concepts opens an embedded view inside a lab. |
| `/practice` | Labs. Start opens the first mission. Continue opens the first unfinished mission. Resume opens the saved draft. Review appears when the course is complete. |
| `/practice#<lab-id>` | Anchors for the seven guided rows. Expand Missions for individual tasks and Open sandbox. Concepts lists related experiments when mapped. |
| `/playground/<lab-id>` | Shared workspace. Use the three mode buttons in a beginner lab. A Challenge link on the Labs row opens its test directly. [Mode links and goals](product-guide.md#challenge). |
| `/practice/path#level-0` through `#level-5` | Roadmap footer, Labs introduction, level links and playground back-links. Groups missions differently from the homepage. |
| `/problems/<slug>` | Five Design brief links on lab rows. Expand [More design briefs](http://localhost:3000/practice#cases) for the other 13. A matching name alone does not mean a playable lab exists. |
| `/practice#previews` | Expand [Unfinished prototypes](http://localhost:3000/practice#previews) for three draft playgrounds. These contain sample content from other systems. |

### Route inventory

The production route manifest contains 63 concrete page paths excluding framework error routes and the favicon. Fragments, modes, missions and challenge queries reuse those pages.

- Main pages (3) — `/`, `/practice`, `/practice/path`.
- Experiments (10), under `/experiments/` — `backpressure`, `bottlenecks`, `caching`, `indexing`, `load-balancing`, `networking`, `replication`, `scaling`, `sharding`, `throughput`.
- Beginner playgrounds (5), under `/playground/` — `url-shortener`, `pastebin`, `rate-limiter`, `notifications`, `web-crawler`.
- Beyond the cohort (2), under `/playground/` — `chat-application`, `news-feed`. Both appear in the main list alongside beginners.
- Prototypes (3), under `/playground/` — `file-storage`, `api-gateway`, `search-autocomplete`.
- Briefs (18), under `/problems/` — `ai-agent-orchestrator`, `api-gateway`, `chat-application`, `file-storage`, `job-scheduler`, `kafka-messaging-system`, `llm-gateway`, `multi-region-ledger`, `news-feed`, `notification-system`, `rag-hybrid-search`, `rate-limiter`, `realtime-analytics-pipeline`, `search-autocomplete`, `uber-dispatch`, `url-shortener`, `youtube-streaming`, `zero-downtime-sharding`. The five linked to guided playgrounds are URL Shortener, Rate Limiter, Notification System, Chat Application and News Feed.
- Archived simulations (6), under `/labs/` — `consistent-hashing`, `llm-latency-cost`, `rag-hybrid-search`, `rate-limiter`, `url-shortener`, `watermarks-windowing`. The URL Shortener and Rate Limiter here are older implementations. Share the `/playground/` links for the beta.
- Archived outlines (14), under `/tracks/` — `ai-systems`, `caching`, `data-engineering`, `databases`, `distributed-systems`, `fundamentals`, `infrastructure`, `messaging`, `microservices`, `networking`, `observability`, `reliability`, `security`, `staff-leadership`. These display topic titles. They have no links in the current main navigation.
- Compatibility entries (2) — `/library` and `/playground/notification-intake`. The latter redirects to Notifications. Library preserves `#cases` and `#previews` under Labs, sends `#labs` to Labs and otherwise goes home, including `#curriculum`.

### Other link behavior

- `/#level-1` forwards to `/practice/path#level-1`. Use `/#concept-1` to open the first concept. Old homepage fragments for labs, beginner, intermediate, library and cases forward to Practice. Some fragments have no matching section there.
- `?mission=<id>` selects a guided mission. IDs are case-sensitive. `?mode=sandbox` opens free experimentation. Challenge links use that query plus `&challenge=<slug>`. The Challenge button is selected when the challenge matches. A bare playground link may restore a draft.
- No current navigation links to the archived track or lab catalogs were found. Those pages still resolve from saved links. A hidden menu entry is different from an unlisted archive.

## After validation

Recommended direction if learners confuse the maps — keep Roadmap for concepts and Labs for practice, with Challenge inside each lab. Make Continue and Resume distinguish the next task from the last workspace. Keep prototypes outside the beginner sequence.

Before retiring the secondary map, give both primers, the first short-link sequence and milestone progress a home. Replace home footer, Labs, level and playground back-links together. Preserve saved mission IDs, primer records and old fragments, including redirects from home. A level can span several labs, so send a legacy level to a relevant group of choices. Test direct bookmarks, Back, refresh, saved progress and empty profiles. No navigation changes were made in this audit.

## Verification sources

[Home](../src/components/learning/ConceptMap.tsx) · [Labs](../src/components/learning/BeginnerPath.tsx) · [Six-level UI](../src/components/learning/Curriculum.tsx) · [Mission grouping](../src/components/learning/firstJourney.ts) · [Intermediate inventory](../src/components/learning/intermediate.ts) · [Catalog](../src/content/catalog.ts) · [Mode and draft resolution](../src/components/learning/resume.ts).

After a build, compare the page paths in `.next/prerender-manifest.json` against this list. Check menu entries and fragment destinations in the browser separately. The manifest alone cannot verify client-side selection or discoverability.
