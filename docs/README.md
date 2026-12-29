# SysForge · Beginner beta

**Feature freeze for learner validation.** The question for this release is whether a beginner can change a system, spot a failure, repair it and explain the result using evidence. The [mission completion plan](playground-todo.md#mission-completion-plan) has reached the [Phase E rehearsal](mission-validation.md). Hold features steady for one moderated pilot before the five-person study.

[Product design](sysforge_master_blueprint.md) · [Architecture](simulation-platform-plan.md) · [Learning path](curriculum-blueprint.md) · [Product guide](product-guide.md) · [Navigation audit and route inventory](navigation.md) · [Study protocol](beginner-usability.md) · [Learner tasks](beginner-task-cards.md) · [Blank scorecard](beginner-scorecard.csv)

## What is actually built

| Area | Available in this build | Validation scope |
| --- | --- | --- |
| Learn · Layer A | 10 live experiments across the first three concept levels. The other 10 topics are previews. | Existing experiments and links into practice |
| Build · Layer B | Five beginner labs with 25 guided missions, Sandbox, inspectors and planning tools | URL Shortener 9, Pastebin 3, Rate Limiter 4, Notification System 5, Web Crawler 4 |
| Challenge · Layer C | Five fixed tests inside the same playgrounds | One per beginner lab, with independent scoring and a fixed budget |
| Additional guided work | Chat Application and News Feed, four missions apiece, are grouped under Intermediate labs | Outside this study. Neither has the new third mode |
| Other content | Three unfinished prototypes, 18 design briefs, legacy lab path redirects, 14 historical track outlines and six archived labs | Excluded from beta task counts |

A mission is one guided task. A Challenge is a timed test of an architecture. A design brief is a written prompt. These counts overlap by system and should never be added together as a total number of labs.

## Evidence and open questions

- The Labs card redesign passed **178 automated tests**, the production build and lint on the changed files. Browser checks covered restored progress, the old Level 1 bookmark, desktop mission layout, five cards at 375 px width and optional resources. The nine-task AI walkthrough preceded the final card redesign. [Reproduction commands](../README.md).
- An AI walkthrough exercised H, U, N, R, W, P, X, E and S. The database inspector duplicated controls after Apply, and replacing a counter produced an unclear error. Both fixes were checked again in the browser. [Earlier AI pilot](beginner-ai-pilot.csv) and [Phase E observations](beginner-ai-phase-e.csv) are historical.
- **Human validation is pending.** The participant rows in the CSV are a schedule. Leave them blank until real sessions. The actual study samples Guided Build and shared tools. It does not establish usability of every mission, all ten experiments or the five Challenge tests.
- Watch for confusion between Continue and Resume, accepted and delivered work, or pending and failed requests. Ask for the learner's interpretation before offering help.

## Freeze and decision after testing

1. Keep these features, routes, workloads, scoring rules and task wording stable for the cohort. Keep the same build and browser origin across a participant's sittings. Record any blocker, the build and affected attempts. If a fix changes the task, pilot again before combining results.
2. Pilot with one person, then run five fresh beginner sessions. Use the [study decision rule](beginner-usability.md) per core task. Target at least four independent finishes and at least three independent finishes with an evidence-based explanation out of five valid attempts. Review onboarding, comparison, estimation and resume separately.
3. After reviewing results, address misleading feedback, lost work and recurring blockers first. Retest affected tasks with fresh learners. If Challenge comprehension remains untested, run a separate follow-up with one unfamiliar workload. Keep those observations separate from the guided scorecard.
4. Check whether the [simplified navigation](navigation.md) made progress and returning to a draft clear. Only then prioritize further content. Candidates include concept 11, synchronous versus asynchronous processing, and reviewing Chat and News Feed for a future intermediate cohort. Neither is scheduled.

## Which documents to use

| Reference | Use |
| --- | --- |
| [Layer A curriculum](layer-a-curriculum.md) and [experiment guide](layer-a-build-guide.md) | Ordered concepts and experiment design constraints. Entries 11–20 are proposals |
| [Playground backlog](playground-todo.md) | Validation tasks and deferred ideas |
| [Original planning documents](archive/README.md) | Earlier vision, simulation phases, retired six-level curriculum and scenario proposals |
| [231-topic audit](curriculum-audit.csv) and [RAG sample](rag_lab_sample.html) | Historical data and standalone mockup, excluded from release counts |

Use this page for release scope and the [route inventory](navigation.md) for what is exposed. If they diverge from the implementation, reconcile them against the registry and the built routes before changing learner-facing content.

[Activation funnel and event checks](activation.md) covers Phase F2 measurement.
