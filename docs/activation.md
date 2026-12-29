# Activation funnel

Vercel Analytics handles pageviews. The custom funnel uses the [PostHog capture API](https://posthog.com/docs/api/capture) directly. No replay, automatic click collection or user profiles.

## Enable collection

1. In PostHog, create a project and copy the public project token starting with `phc_`. Never use a personal API key.
2. In Vercel project settings, add these environment variables to Production. Set the region to match the project. US is the default. Use a separate test project for previews or leave them unconfigured.

```dotenv
NEXT_PUBLIC_POSTHOG_TOKEN=phc_REPLACE_WITH_PROJECT_TOKEN
NEXT_PUBLIC_POSTHOG_REGION=us
```

3. Use `eu` for EU hosting. Redeploy after changing public variables. To disable tracking, remove the token and redeploy. Missing token or unsupported region skips custom analytics.
4. Check live events in PostHog. Create a funnel with the four steps below, in order. Filter on the event property `cohort=first` and save to a dashboard. Use unique users for this funnel because each distinct ID represents one browser session. Use a one-day conversion window to allow for long active sessions. A separate optional funnel can follow the four demo events in order.

## Weekly check

Choose the same date range and deployment for every count. Use event counts and filter on `cohort=first`. Each of the following happens at most once per measured session.

| Event | Question |
| --- | --- |
| session_started | How many new browser sessions did we see, including deep links? |
| first_lab_opened | Did any beginner workspace finish loading? |
| first_mission_started | Did an uncredited guided mission open? |
| session_activated | Was at least one new beginner mission credit saved? |

First-session activation (%) = 100 x session_activated / session_started. Leave blank if there are no starts. Repeat for returning sessions separately. Do not sum lab or mission totals to estimate unique sessions.

## Find friction

- Compare home_viewed, demo_surge_clicked, demo_recovered and demo_cta_clicked. The demo is optional. A learner can go straight to a lab.
- Inspect lab_opened by lab and first source (hero, demo, practice, other or direct). Direct includes new tabs and unrecognized referrals. A session can visit several labs. The first_lab_opened event names the first one.
- Filter mission_started and mission_completed to the same lab and mission. For URL Shortener check wire, link and load. Compare hint_requested and solution_revealed for that same pair. Starts mean displayed, not active work. A gap is a reason to watch the task, not proof of confusion.
- sandbox_entered and challenge_entered include direct entries. feedback_clicked measures opening the feedback link, not submitting an issue.
- After deployment, use a fresh browser profile and open Home, increase traffic, upgrade the app, enter the lab from the demo and finish Wire a service. Check the events above in PostHog. Reload and replay. No second activation should appear.

## Limits

A session rolls over after 30 minutes without a measured action or route change. Only the first observed session on a browser without saved mission history gets the first label. Each step counts once per session, per lab or per lab and mission as appropriate. First source is retained per lab. Mission completion requires a new credit in the existing progress store. Replays, foundations, archive and mode changes cannot award activation.

These are aggregate estimates. Sessions crossing reporting or idle boundaries, concurrent tabs, cleared storage, blocked analytics and older visitors without saved progress can skew ratios. There is no cross-device matching or individual exit log. A random distinct ID rotates on session expiry. No persistent user ID, typed input, generated URL, layout, simulation payload or raw query is sent in event properties. Browser storage holds the latest activity time, cohort, sources and deduplication keys under sysforge.funnel.v2. Storage failure skips measurement. Existing pageviews are separate.
