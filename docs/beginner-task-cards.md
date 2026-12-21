# SysForge learner tasks

Your facilitator will give you one task at a time. Think aloud as you work. Tell us what you expect before you run something and show us what convinced you afterward. Use the help you would normally use. You can stop at any time.

---

## H · First visit

You can write a small API and want to learn what happens behind it. Starting on the homepage, find where you would build your first working short link. Stop when you are ready to place components. What do you expect to do first?

---

## U · URL Shortener

Start with an empty canvas. Build a system that lets you create a short link to https://example.com/summer and open it. Show where your destination was saved.

Now try **Find the limit**. Predict what will happen at 1,200 requests per second, then run the experiment. Show where work piles up, try a repair and prove the system has caught up. What did your repair cost?

---

## N · Notification System

Open **Consumer capacity**. A campaign sends 12,000 notifications. The senders are stuck at 25% speed. Run it once. Did everyone get their message by 14 seconds? Change the design so everyone does. Keep the workload and slowdown unchanged. Show how you checked.

---

## R · Rate Limiter

Open **Atomic counters**. One customer uses two app servers. Together they should allow just 10 requests per second. Run the test and see whether the customer can exceed that limit. Keep both servers serving traffic and enforce the limit. Show which requests got through and which were refused.

---

## P · Pastebin

In **Storage budgets**, start with Starter. Save and reopen a short note. A teammate wants to share a 50 MiB dump the same way. Try it and explain the result. Use **Metadata and objects** to save and reopen the full dump. Show what each store holds.

---

## W · Web Crawler

Open **Deduplication**. The crawler keeps finding links back to pages it already knows. Run it once and show an example. Change the design so it fetches all six pages without repeat downloads. Keep the site's pacing rule. Show what changed in the next run.

---

## X · Compare two designs

Return to URL Shortener. Compare two versions of your system that differ in one component's capacity. Give both the same traffic. Show which version you would choose and why. What would change your mind?

---

## E · Plan for growth

Use the URL Shortener planning tools. Before checking your answer, estimate how many app servers you need with the settings shown. Keep those settings, double the daily number of links created and predict what happens. Check it and explain any surprise.

---

## S · Come back tomorrow

Find somewhere to experiment freely in a challenge where you completed a step. Return to guided learning. Predict what will survive a page refresh. Refresh, visit the homepage and find your way back to your progress. What, if anything, did you expect to find that is missing?
