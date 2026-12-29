# Navigation audit · Frozen beta

**Can a learner reach everything?** All ten live experiments, five beginner labs and five challenges have normal UI entry points. The two top-level choices are [Roadmap](http://localhost:3000/roadmap) for concepts and [Labs](http://localhost:3000/practice) for missions, progress and challenges. The separate [archive](http://localhost:3000/archive) keeps older work off the Labs page. Existing practice bookmarks forward to the matching section. The **10 planned concepts** link opens level 4. Levels 4 and 5 each contain five proposals.

## What happened to /practice/path#level-1?

This used to select **Build a backend** on a separate six-level map. The map combined primers, single missions, groups of missions and planned topics. The live concept roadmap instead uses five levels starting with Foundations. To avoid two meanings for Level 1, only the concept roadmap now uses levels.

The old page is a compatibility entry. [Level 1](http://localhost:3000/practice/path#level-1) now opens Labs at URL Shortener, the first lab in that group. Pastebin is the next row. The two primers are under URL Shortener → View missions → Optional resources. Their local completion records and direct first-journey links remain available. Mission progress appears on each lab row.

## Finding things through the UI

| Destination | Entry point and behavior |
| --- | --- |
| `/` | Home. Start the guided URL Shortener lab or continue the latest lab in its saved mode. Browse labs, try a live traffic spike, watch the optional narrated tour, explore concepts or attempt the viral link challenge. |
| `/roadmap` and `/roadmap#concept-1` through `/roadmap#concept-20` | Roadmap. Expand a topic for its question, prerequisites, experiment if live and relevant practice. Open experiment launches a live topic. A returning learner may see Continue learning above the map for a saved beginner draft. |
| `/experiments/<slug>` | Ten standalone pages. [Experiment guide and exact links](product-guide.md#learn). An experiment can offer Apply in a lab. Review concepts opens an embedded view inside a lab. |
| `/practice` | Labs. Start opens the first mission. Continue opens the first unfinished mission. View missions includes a Saved workspace link when the draft differs from the main action. Review appears when the course is complete. |
| `/practice#<lab-id>` | Anchors for the seven guided cards. Only one mission list opens at a time. View missions reveals a numbered list with concepts, Done and Up next. Practice independently contains Sandbox and any Challenge. Optional resources groups related concepts, primers and design briefs where available. |
| `/playground/<lab-id>` | Shared workspace. Use the three mode buttons in a beginner lab. A Challenge link under View missions → Practice independently opens its test directly. [Mode links and goals](product-guide.md#challenge). |
| `/practice/path#level-0` through `#level-5` | Legacy links only. Levels 0–2 open URL Shortener, 3 opens Notifications, 4 opens Intermediate labs and 5 opens design briefs. Without a recognized hash the destination is Labs. |
| `/problems/<slug>` | Five Design brief links under View missions. Expand [More design briefs](http://localhost:3000/archive#cases) for the other 13. A matching name alone does not mean a playable lab exists. |
| `/archive#previews` | Expand [Unfinished prototypes](http://localhost:3000/archive#previews) for three draft playgrounds. These contain sample content from other systems. |

### Route inventory

The production route manifest contains 63 concrete page paths excluding framework error routes and the favicon. Fragments, modes, missions and challenge queries reuse those pages.

- Main pages (2) — `/`, `/practice`.
- Experiments (10), under `/experiments/` — `backpressure`, `bottlenecks`, `caching`, `indexing`, `load-balancing`, `networking`, `replication`, `scaling`, `sharding`, `throughput`.
- Beginner playgrounds (5), under `/playground/` — `url-shortener`, `pastebin`, `rate-limiter`, `notifications`, `web-crawler`.
- Beyond the cohort (2), under `/playground/` — `chat-application`, `news-feed`. Expand [Intermediate labs](http://localhost:3000/archive#intermediate).
- Prototypes (3), under `/playground/` — `file-storage`, `api-gateway`, `search-autocomplete`.
- Briefs (18), under `/problems/` — `ai-agent-orchestrator`, `api-gateway`, `chat-application`, `file-storage`, `job-scheduler`, `kafka-messaging-system`, `llm-gateway`, `multi-region-ledger`, `news-feed`, `notification-system`, `rag-hybrid-search`, `rate-limiter`, `realtime-analytics-pipeline`, `search-autocomplete`, `uber-dispatch`, `url-shortener`, `youtube-streaming`, `zero-downtime-sharding`. The five linked to guided playgrounds are URL Shortener, Rate Limiter, Notification System, Chat Application and News Feed.
- Archived simulations (6), under `/labs/` — `consistent-hashing`, `llm-latency-cost`, `rag-hybrid-search`, `rate-limiter`, `url-shortener`, `watermarks-windowing`. The URL Shortener and Rate Limiter here are older implementations. Share the `/playground/` links for the beta.
- Archived outlines (14), under `/tracks/` — `ai-systems`, `caching`, `data-engineering`, `databases`, `distributed-systems`, `fundamentals`, `infrastructure`, `messaging`, `microservices`, `networking`, `observability`, `reliability`, `security`, `staff-leadership`. These display topic titles. Expand [Archive](http://localhost:3000/archive#archive), then Topic outlines. The six earlier simulations are also listed in Archive.
- Compatibility entries (3) — `/practice/path`, `/library` and `/playground/notification-intake`. The latter redirects to Notifications. Library preserves `#cases` and `#previews` under Labs, sends `#labs` to Labs and otherwise opens the roadmap, including `#curriculum`.

### Other link behavior

- Old home level fragments use the same destinations as the former path page. Old `/#concept-N` links forward to `/roadmap#concept-N`. Former Labs, beginner and library fragments go to Labs. Cases, previews and intermediate fragments open the appropriate section.
- `?mission=<id>` selects a guided mission. IDs are case-sensitive. `?mode=sandbox` opens free experimentation. Challenge links use that query plus `&challenge=<slug>`. The Challenge button is selected when the challenge matches. A bare playground link may restore a draft.
- Each playground header returns to its lab row or the prototype section. Brief links back to intermediate rows automatically open the section. The archive uses separate learning formats and scores.
- The archived dispatcher implements six labs. Metadata-only slugs for HNSW, data skew and cache stampedes have no simulation and are excluded from routing.

## What to watch during validation

Observe whether new learners find Start, find a saved workspace under View missions, discover the Challenge button and return from a concept review. If someone uses an old bookmark, check where they expected to land. Preserve mission IDs, saved layouts and primer records when addressing reported issues.

## Verification sources

[Home](../src/app/page.tsx) · [Roadmap](../src/components/learning/ConceptMap.tsx) · [Labs](../src/components/learning/BeginnerPath.tsx) · [Bookmark mapping](../src/components/learning/legacyNavigation.ts) · [Mission order](../src/components/learning/path.ts) · [Returning learners](../src/components/learning/ContinueLab.tsx) · [Intermediate inventory](../src/components/learning/intermediate.ts) · [Catalog](../src/content/catalog.ts) · [Mode and draft resolution](../src/components/learning/resume.ts).

After a build, compare the page paths in `.next/prerender-manifest.json` against this list. Check menu entries and fragment destinations in the browser separately. The manifest alone cannot verify client-side selection or discoverability.

## Launch essentials

- The footer links to public GitHub Issues for feedback. A GitHub account is needed to post. Never include private URLs or credentials.
- Tab to Skip to content. The homepage demo offers Pause and Step 1s during a run. Reduced motion starts in manual mode.
- The sitemap covers the home, practice, roadmap and methodology pages, five beginner playgrounds, ten experiments and three matching design briefs. Mission and mode links share their lab's canonical URL.
- Archive, prototype, retired and intermediate pages stay out of the sitemap. Check the production origin in `src/app/seo.ts` if the domain changes.
