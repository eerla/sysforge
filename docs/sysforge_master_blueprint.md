# SysForge product design · Beginner beta

[Release status](README.md) · [Architecture](simulation-platform-plan.md) · [Learning path](curriculum-blueprint.md) · [Original vision](archive/sysforge_master_blueprint.md)

## What learners should discover

A learner who can write an API should be able to explain why an architecture works, where it fails and what a repair costs. A correct diagram or a green check alone cannot demonstrate that understanding. For example, keep demand at 1,200 requests per second and show why a second application server cannot remove a queue at a database limited to 1,000 per second.

## Two entry points, three learning experiences

| Experience | Learner action | Evidence |
| --- | --- | --- |
| A · Roadmap | Try one concept in a working example. Change one variable and predict the result. | A request path, measurement or state change that explains the mechanism |
| B · Labs | Choose Guided Build or Sandbox. Add and connect components, inspect individual requests and run traffic. | A working design, diagnosis of a failure and a verified repair |
| C · Challenge | Use the third mode inside a beginner lab. Test a design against fixed demand, success conditions and budget. | Measured outcomes, costs and an explanation of trade-offs |

The roadmap has five concept levels. The lab cards have their own mission order. Prerequisites are suggestions. Learners can start with a system, review a related concept in context and return to their work.

## Interaction principles in the frozen build

- Make one action prominent. On the roadmap a returning learner can reopen a recent beginner draft. In Labs the main action advances guided learning. A separate draft link may return to Sandbox or Challenge.
- Keep one mission list open. Show the goal and progress before the list. Number guided missions, name the concept and distinguish Done and Up next. Group independent practice separately from optional resources.
- Keep the architecture visible. The inspector explains the selected component. Persistent controls run the simulation. The lower drawer holds requests, metrics and planning tools. Guided Build groups advanced controls under More tools.
- Ask for predictions on selected missions. A wrong guess is allowed. Show the observed failure, let the learner diagnose it and check recovery against the lesson criteria. Distinguish a replay from lost progress.
- Use simulated data and disclose simplifications. Compare equal workloads and show pending work alongside latency, throughput and cost. A successful enqueue alone cannot prove delivery.

## Release boundary

The [study](beginner-usability.md) exercises five beginner systems. Human results are pending. The earlier catalog, track counts, six-level map, interview coverage and prototype ideas are historical context. The [backlog](playground-todo.md) separates existing material from possible expansion. Keep the study build stable until the evidence is reviewed.
