# Beginner validation · Can a learner diagnose a system?

**Decision** — Before expanding beyond the frozen beginner beta, find out whether someone who can code an API can build a working path, spot a failure, change the design and defend the result with evidence. A green mission alone earns no understanding points.

**Facilitator update.** The homepage offers a live demo and lab entry. Roadmap lists concepts. Labs has five beginner cards. View missions opens one list at a time. Continue selects the first unfinished mission. View missions offers Saved workspace when it differs from the main action. Home and Roadmap continue the latest lab in its saved mode, using the first unfinished mission for Guided Build. Observe whether learners distinguish these actions. The former six-level path now forwards to Labs. Keep these cues off the learner's screen. Do not substitute the timed Challenge mode for the Guided Build tasks. The two modes can intentionally use different workloads and success criteria. Record any mode confusion before helping.

Use the [learner cards](beginner-task-cards.md) one at a time. Duplicate the [session scorecard](beginner-scorecard.csv) for the study. Keep this guide and the scores off the shared screen. The rows are a schedule for five people. No human observations are recorded here. Keep pilot and AI walkthroughs separate.

## Run the study

1. Recruit five developers who have written a simple API or script, have little system design experience and have never used SysForge. Include both people who know what a cache is and people who have never used one. Exclude contributors. Pilot once with a sixth person to check timing and instructions. Freeze the build and wording for the five sessions.
2. Build the frozen revision once with `npm run build`, serve it with `npm run start` and use the printed home URL throughout. Record the revision and any local changes. Use a fresh browser profile per person on a desktop, with local storage enabled. Check all five routes in a separate profile. Record build, browser and screen size. Keep one origin and profile across breaks. Never clear a learner's personal browser data.
3. Allow 75 minutes. Budget 5 minutes for consent and background, 3 for H, 12 for U, 8 each for the four rotating labs, 5 for a break, 4 each for X, E and S, and 6 for debrief. Offer two sittings if needed. Keep H and U first to test onboarding. Follow the CSV order for the middle four to vary practice and fatigue. Record actual order if it changes.
4. Use Guided Build unless the learner chooses otherwise. Let them find each mission by title. Later missions deliberately sample harder situations without requiring every preceding lesson. Track missing prerequisites separately. This is a test of selected tasks across five labs. It does not cover every mission or the fixed Challenge tests.
5. Use anonymous IDs. Ask permission for notes and separately for recording. Skip recording by default. Use sample addresses only. Store completed sheets privately outside the repository and agree on a deletion date. A participant can skip a task or leave at any time.

**Opening script**

> We're testing the playground. If something is confusing, that's useful for us to see. Please say what you're looking for, what you think will happen and what surprised you. Use the built-in help whenever you want. I'll usually watch quietly. May I take anonymous notes?

Ask “What have you built recently?” and “What happens after someone clicks a short link?” Record their starting model without teaching. Avoid a feature tour.

## Observe consistently

Start timing after the learner reads the card. Stop at demonstrated success, giving up or the time limit. Pause for technical interruptions. Mark the first stall at its onset when they repeat an ineffective action twice, ask for help or spend 45 seconds without progress. Reading and deliberate reasoning are progress. Record the visible control, expectation and next action.

- First ask “What are you looking for?” This neutral prompt is free. After another 45 seconds stuck, offer a hint. Allow earlier help on request. Log the exact help and whether it changed their next action.
- Escalate from a location cue to a conceptual hint to an explicit step. After a further minute stuck, offer to demonstrate or move on. Freeze the original outcome before a demonstration. If an early failure blocks a later task, set up that later task separately and note the handoff. Never count the rescued first attempt as independent.
- Before a change ask “What do you expect to see?” Afterward ask “Show me where you see that” and the transfer question below. Then ask “How confident are you in your explanation?” and “How easy was this task?” Use 1–5 from guessing to very confident and very difficult to very easy. Include probes in the time budget but log task seconds before the probes.

## Facilitator key

Accept any design that meets the same constraints. Use the paths below only for recovery. Capture a before and after reading or a trace, even if a mission badge appears.

| Card and starting point | Observable success | Ask afterward and listen for |
| --- | --- | --- |
| H · Homepage | Finds the URL Shortener playground and the blank building surface without a deep link. Record first click and time to canvas. | “What would you do if you wanted fewer instructions?” Can they distinguish guided work from free experimentation? |
| U · /playground/url-shortener | From Blank, wire traffic → app → database. In Create and open, create a link (201), open it (302) and locate its destination in the database. In Find the limit record the prediction without grading it. With Default load apply 1,200/s and Run. At the automatic pause identify the backed-up database. Accept lowering traffic to 500/s or raising database capacity to 1,500/s. Apply, Run and show zero waiting and one healthy second. Record wiring, request, diagnosis and repair separately. | “Would another app server fix this?” The database handles 1,000/s and the app 1,500/s under defaults. More app capacity alone leaves the bottleneck. Ask what changes if the team must maintain demand or cannot afford a larger store. |
| N · /playground/notifications · Consumer capacity | Run to the end and note remaining jobs. Connect outbox to another worker or increase sender capacity to 4,000/s. Rerun with 25% speed and verify 12,000 delivered by 14 s without losses. | “If the queue were twice as large, would everyone receive a message sooner?” Acceptance differs from delivery. A bigger buffer cannot raise worker throughput. |
| R · /playground/rate-limiter · Atomic counters | Observe separate allowances. Select west and switch Request counter from counterB to counterA, or make the equivalent change on east. Rerun with both apps. Look for 30 allowed, 30 intentional 429s and peak 10. | “What happens if a third server gets its own counter?” Independent counters multiply the allowance. A shared atomic decision enforces one limit. A 429 can mean success. |
| P · /playground/pastebin · Storage budgets | Starter saves and opens a small note. The 50 MiB attempt exceeds the 16 MiB store (507). In Metadata and objects, predict the result of a 50 MiB write. The guided starting layout has no path to the body store (503). Identify what the reference does, connect api → files, then create and open the same ID. Inspect index and files. | “What if the index survives but the file disappears?” A reference cannot reconstruct the bytes. Two stores add a dependency and cleanup work. |
| W · /playground/web-crawler · Deduplication | Find a repeated URL in the initial trace. Connect frontier → seen. Rerun and verify six distinct pages, zero repeats and no host spacing violations. | “If a page times out after it was marked seen, what do we know?” Claiming a URL prevents duplicate scheduling. Successful download still needs separate tracking and retries. |
| X · URL Shortener · same mission for both runs | Pause a wired system at 1,200/s with the original 1,000/s database. Save baseline, raise database capacity to 1,500/s, Apply and Compare designs. Show a change in completions or backlog and justify a choice. | “Why keep traffic fixed?” Comparison starts with empty stores and baseline generator rates. Faster successful requests alone can hide failed or unfinished work. |
| E · URL Shortener · Estimate capacity | Enter a prediction, Check estimate, hide the calculation, double daily creations and check again. If left open, the calculation updates automatically. Applying traffic is outside this task. Observe the calculation. Score the process even if the first guess is wrong. | “Why can the server count jump by a whole server?” Daily creations and opens become peak requests per second. Divide by usable per-server capacity and round up. This sizes the app tier only. |
| S · Any lab with completed work | Record current progress, switch to Sandbox and back, refresh and locate saved progress from home. Verify the same completed milestone. | “What did you expect to persist?” Distinguish course progress from saved layouts and temporary records. Record unexpected loss or confusing resume behavior. |

If U failed, prepare Starter and the specified load before X. If no mission was completed, mark S skipped. If navigation fails, give the route, record help and continue. Avoid explaining the answer before the transfer probe.

## Score one row per person and card

Open the CSV in a spreadsheet. Use the following codes. Blank means unobserved. Record all help in sequence, including self-selected help.

| Field | Recording rule |
| --- | --- |
| Outcome | I = completed independently using ordinary UI, goals or concept guides. H = completed after a hint or facilitator cue. D = completed by following explicit steps, Reveal solution, a walkthrough or Starter on U. F = attempted but unfinished, timed out or only watched a demonstration. T = technical interruption prevented assessment. S = skipped. Prescribed layouts on P and other cards are free. |
| Understanding | 0 = incorrect or cannot explain. 1 = describes what happened or names the right component. 2 = uses observed evidence to explain cause and correctly predicts the follow-up. Score independently of outcome, including F if probed. Leave blank if not asked. |
| Stage | Use the earliest breakdown among find, wire, configure, run, read, diagnose, repair, verify and resume. Record later stalls in notes. |
| Evidence and recovery | Capture the learner's words separately from your interpretation. Note before → after, help used, what finally worked and any unresolved confusion. Assign the same issue ID to the same underlying obstacle across cards. |

**Example for calibration only** — A learner sees pending jobs, reveals the extra-worker instruction, finishes N, then says a bigger queue would deliver faster. Score D and 1. The learner can describe the symptom but has not explained throughput. If they instead predicted and explained the buffer trade-off using delivery counts, score D and 2.

## Turn observations into a fix list

Filter by Task. Count I, H, D and F as attempts. Report T and S separately with reasons. Use counts with denominators for this small study. Keep each challenge visible. Do not average strengths in one lab over failures in another.

| Task | Attempts | I / H / D / F | Independent with understanding 2 / attempts | Missing probes | Median independent seconds | First recurring stall | Issue IDs |
| --- | --- | --- | --- | --- | --- | --- | --- |
| H | | | | | | | |
| U | | | | | | | |
| N | | | | | | | |
| R | | | | | | | |
| P | | | | | | | |
| W | | | | | | | |
| X | | | | | | | |
| E | | | | | | | |
| S | | | | | | | |

For example, with the supplied CSV order, independent U successes with demonstrated understanding are counted by `=COUNTIFS(C2:C46,"U",G2:G46,"I",I2:I46,2)`. Flag confidence 4–5 with understanding 0 for review even when the task passed. Inspect low ease (1–2) among independent successes for friction. Review technical failures individually. A reproducible product bug that blocks work belongs in F and the issue log.

**Debrief** — Ask “When did you first feel lost?”, “Which result looked successful but was hard to explain?”, “What would you try tomorrow without hints?” and “If we changed one thing before you returned, what should it be?” Ask for a concrete moment on screen.

| Issue ID | Unique learners / exposed | Task and stage | Observation | Suspected cause | Smallest change | Priority and owner | Retest evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| | | | | | | | |

Group by observed obstacle and count each person once per issue. Prioritize reproducible false feedback or lost work first. Next address blockers or the same wrong mental model seen in two or more learners. Then address recoverable friction. If learners cannot find Run, test control placement. If they run successfully but equate acceptance with delivery, test clearer labels and a side-by-side count. Change one thing per hypothesis.

**Proposed decision rule** — Aim for at least four of five independent finishes and at least three of five independent finishes with understanding 2 on each of U, N, R, P and W. Require five valid attempts per core task before calling it ready. Investigate missed targets and repeated blockers on H, X, E or S before expanding. Retest affected tasks with fresh beginners on the same workload and compare stalls, help and explanations. These thresholds guide iteration and cannot establish population-wide success.
