# Validation and deferred work

[Release status](README.md) · [Current learning path](curriculum-blueprint.md) · [Original build order and scenario ideas](archive/playground-todo.md)

## Mission completion plan

This five-phase plan governs guided credit in the 25 beginner missions. The archived workspace phases and the three product layers are separate. Keep new content on hold.

| Phase | Priority | Scope and exit check | Status |
| --- | --- | --- | --- |
| A | Critical | Shared participation and credit checks. Starter, saved layouts, blind Run, Sandbox and Challenge alone earn no guided credit. Keep existing progress. | Implemented |
| B | Critical | Notification System retries and idempotency. Observe duplicate effects, configure the recipient, verify recovery and explain the result. Keep the outage in Sandbox. | Implemented |
| C | High | Rate Limiter, Web Crawler and URL Shortener. Require a relevant decision and fresh evidence, including when a working layout already exists. | Implemented |
| D | High | Review procedural missions across all five labs. Replace steps that can be followed without reasoning with small, meaningful decisions. Preserve direct experimentation. | Implemented |
| E | Required | Run regression tests and a full beginner walkthrough. Check navigation, clarity, progress retention, alternate valid solutions and mode isolation. Record results and freeze the build for the study. | [AI rehearsal complete](mission-validation.md). Feature freeze for pilot |

At each handoff update this table and the [credit rules](product-guide.md#how-mission-credit-works). Test both the intended solution and attempts to bypass it. Record any open issues before advancing. Existing completion records remain valid.

## Frozen baseline

- Five beginner labs with 25 guided missions, Sandbox and five [fixed engineering tests](product-guide.md#challenge).
- Ten live concept experiments with links into practice. The roadmap identifies the remaining ten as planned.
- The Labs redesign has one expanded card at a time. Guided missions, independent practice and optional resources have separate sections. Browser checks covered saved progress, switching cards at phone width and the old Level 1 bookmark.
- Selected missions support prediction, diagnosis and verified recovery. Shared tools include component guides, a live inspector, comparison, capacity planning and saved layouts. See [feature availability](product-guide.md) for differences across systems.

## After Phase E · real learners

1. Run one moderated pilot using the [protocol](beginner-usability.md) and [task cards](beginner-task-cards.md). Keep the pilot separate from the five scored participants.
2. Observe five fresh beginners on the same build. Use a copy of the [scorecard](beginner-scorecard.csv). Check whether they can distinguish guided progress from a saved draft and support their diagnosis with measurements.
3. Review per-task outcomes and understanding. Investigate misleading feedback, lost work and recurring blockers. Retest affected tasks before expansion.
4. Evaluate Challenge separately if needed. Ask learners to find a test, explain Starter results, change the design and retest against the same constraints. Do not count these as guided completions.

## Decisions after the study

| Candidate | Existing evidence or dependency |
| --- | --- |
| Improve guidance or controls | Prioritize observed errors. Watch whether learners can find advanced tools and understand a replay or a temporary zero count during restoration. |
| Review capacity planning | The URL example can predict demand above the 20,000/s limit for applying a peak to one generator. Test whether learners understand why calculation and application differ. |
| Continue Layer A | [Concepts 11–20](layer-a-curriculum.md) are planned without dates. Synchronous versus asynchronous processing is the first candidate in that sequence. |
| Evaluate intermediate labs | Chat Application and News Feed already run. Review learning quality, missing concepts and suitability for a separate cohort before promoting them. |
| Revisit prototypes | File Storage, API Gateway and Search Autocomplete include sample content from other systems. They need independent review before learner use. |
| Consider further systems or short theory lessons | Use the archived proposal for ideas. Require a specific learner need and a reusable model before adding scope. |

No new lab, challenge or release date is committed by this list. The scenario names and order in the archive describe earlier proposals. For live behavior use the [architecture reference](simulation-platform-plan.md) and the relevant course definition.
