# Event Loop Visualizer

Step through JavaScript and watch the event loop work, in the browser and in Node.js: the call stack, Web APIs, the task and microtask queues, `requestAnimationFrame`, the Node.js loop phases, `process.nextTick` and the libuv thread pool. Every step explains what just happened and why. A pseudocode panel shows which line of the event loop each step is on.

The illustrated theory page (`/theory/`) explains asynchronous JavaScript from the ground up: one thread, the call stack and stack overflow, the heap, queues, callbacks, promises, `async/await`, timers, rendering frames, the Node.js loop and Web Workers. Each idea has an animated SVG diagram or chart with step-by-step narration, and links to examples you can step through.

Live site: https://ichabanivan.github.io/js-event-loop/

## How it works

Your code never runs for real. A small simulator rewrites it (line tags, function frames, `async/await` as generators), runs it against fake timers, fetch, fs, crypto and net, and records one snapshot per step in **virtual time**. The visualizer plays those snapshots back, so you can step, go back and scrub. The simulator runs in a Web Worker and is stopped after 5 s, so an endless loop cannot freeze the page.

Examples marked `realNodeCheck: true` are also run in real Node.js by the tests, and their output must match the simulator's.

## Commands

Requires Node.js 22.18 or later (the tests run TypeScript directly). Developed on Node.js 26.

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Dev server at http://localhost:4321/js-event-loop/ |
| `npm test` | Simulator tests, including the comparison with real Node.js |
| `npm run check` | Type check (`astro check`) |
| `npm run build` | Static build into `dist/` |
| `npm run preview` | Serve the build |
| `npm run format` | Prettier |

Pushing to `main` deploys to GitHub Pages (`.github/workflows/deploy.yml`).

## Add or edit an example

Examples are Markdown files in `src/content/examples/browser/` and `src/content/examples/node/`:

````md
---
title: 'A deep call stack'
slug: deep-call-stack # used in ?example=deep-call-stack
order: 2 # position in the picker
group: basics # picker heading, one of the keys of exampleGroups in src/data/ui.ts
realNodeCheck: true # the tests compare the output with real Node.js
summary: 'One sentence shown above the visualizer.'
expected: # optional: console output the tests expect
  - 'top of the stack'
---

```js
// the code
```
````

Each example also needs a translation per language in `src/content/examples/<mode>/<locale>/<same file>.md` (`ru`, `ua`): only `title` and `summary` in the frontmatter, plus the translated walkthrough if the English file has one. The code is always taken from the English file. A missing translation fails the build.

Then run `npm test`. Use `realNodeCheck: false` for code that depends on the browser (`requestAnimationFrame`, `fetch`) or on timing that real Node.js does not guarantee.

## Where things live

| Path | Contents |
| --- | --- |
| `src/data/` | All copy in English, the source: page text and meta (`site.ts`), UI labels (`ui.ts`), step explanations (`messages.ts`), cheat sheets (`rules.ts`), the theory page and its diagram labels (`theory.ts`) |
| `src/data/ru/`, `src/data/ua/` | The same files in Russian and Ukrainian; their types come from the English files, so a missing key fails `astro check` |
| `src/lib/locales.ts`, `src/lib/i18n.ts` | Languages (Astro `i18n` routing: English at `/`, then `/ru/` and `/ua/`) and helpers for localized text and links |
| `src/content/examples/` | The examples |
| `src/lib/engine/` | The simulator: `transform.ts` rewrites code; `runtime.ts` wires state, promises, timers, network, thread pool and the browser and Node.js loops; `worker.ts` and `client.ts` run it off the main thread |
| `src/components/visualizer/` | The React island: toolbar, editor (CodeMirror), boards, the "courier" chip animation |
| `src/components/theory/` | The theory page's diagrams: one SVG component each in `diagrams/`, CSS keyframe helpers in `svg.ts`, the synced narration in `Steps.astro`. With reduced motion, each diagram freezes on a chosen frame |
| `src/lib/pseudocode.ts` | The event loop as pseudocode and which line a snapshot is on |
| `src/components/`, `src/layouts/`, `src/pages/` | Astro components and pages |
| `src/styles/global.css` | Design tokens (colors for light and dark, type, motion) |
| `src/lib/motion.ts` | Motion tokens for GSAP |
| `tests/engine.test.ts` | Simulator tests |

Several examples come from the book “Distributed Systems with Node.js” by Thomas Hunter II.
