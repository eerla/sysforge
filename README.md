# SysForge

An interactive playground for learning how software systems behave under load, how they fail and what changes when you redesign them.

**Beginner beta · Feature freeze for user validation.** [Current status and next decisions](docs/README.md) · [Feature guide](docs/product-guide.md) · [Navigation and bookmarks](docs/navigation.md)

## Run locally

Use Node 24 and npm from the repository root.

```sh
npm install
npm run dev
```

Open the address printed by the dev server, normally [localhost:3000](http://localhost:3000). Simulations run in the browser. Keep the same browser profile, host and port for local progress.

## Where to start

- [Home](http://localhost:3000/) starts a guided URL Shortener lab or resumes a saved lab. Try the live traffic spike, watch the optional narrated tour or open the viral link challenge.
- [Roadmap](http://localhost:3000/roadmap) offers ten live experiments across the first three levels of the 20-concept plan.
- [Labs](http://localhost:3000/practice) offers 25 guided missions across URL Shortener, Pastebin, Rate Limiter, Notification System and Web Crawler. Each has Guided Build, Sandbox and one fixed Challenge. Start with **Wire a service**.
- Intermediate labs, additional briefs, unfinished prototypes and archived content are separate sections below the beginner labs. The older six-level path forwards to Labs.

## Verify a build

```sh
node --test src/lib/shortLinks.test.mjs src/simulation/*.test.mjs src/components/learning/conceptLinks.test.mjs
npm run build
```

Run ESLint on the changed source files. Use the [moderated study](docs/beginner-usability.md) to evaluate real learners. Automated checks and AI walkthroughs have separate evidence.

## Project references

- [Concept order](docs/layer-a-curriculum.md) and [experiment design](docs/layer-a-build-guide.md)
- [Shared playground](src/components/simulator/Playground.tsx), [simulation engine](src/simulation/engine.ts), [component registry](src/simulation/components.ts) and [challenge tests and goals](src/simulation/engineering.ts)
- [Validation and deferred work](docs/playground-todo.md)

Existing bookmark routes and historical designs are documented in the [docs index](docs/README.md). The archived quiz catalog is separate from the current playgrounds.
