# PLAN — Event Loop Visualizer rebuild (Phase 1)

## Decisions (from your answers, 2026-12-20)
- **Goal:** both a tech-talk demo and a public learning resource for developers.
- **Hosting:** GitHub Pages. No analytics. US English, `og:locale` en_US.
- **No author name and no links** to the presentation. The book stays credited by title only, because its examples are the content.
- **No presenter mode.** Example 1‑5 follows **Node.js 26** behavior.
- **Editor:** CodeMirror 6 (`codemirror` + `@codemirror/lang-javascript`), lazy-loaded inside the island.
- **Mood reference:** awwwards.com/richard-huynh-1. The reference researcher analyzes it in Phase 2.
- **Approach:** rebuild on the required stack in this repo. The old `index.html`/`engine.js` stay buildable until Phase 5 replaces them.

## Sitemap (old → new, English slugs)
- `/` (old single page) → `/`: intro page with crawlable text about the event loop, what you'll see, links to both visualizers, and the book credit.
- Browser tab (client state) → `/browser/`: visualizer island, then the browser cheat sheet (static HTML).
- Node.js tab (client state) → `/node/`: visualizer island, then the Node cheat sheet (static HTML).
- Deep link to an example → `/browser/?example=<slug>`, `/node/?example=<slug>` (client-side; no extra pages).
- New: `/404`, `/styleguide/` (noindex), `robots.txt`, `sitemap-index.xml`, `favicon.svg`.
- Nothing to redirect: the site has never been deployed.

## Migrated / removed / added
- **Migrated:** all 18 examples, about 60 step-explanation messages, both cheat sheets, legends and the simulator footnote. All translated to English (content-inventory.md marks each).
- **Engine changes:**
  - port to TypeScript with the same behavior;
  - fix 3 bugs: close/error order, swapped "not defined" messages, false nesting note;
  - Node 26 timing model: loop bootstrap ≈ 0.5 ms and fs.readFile ≈ 0.5 ms, so example 1‑5 prints 8,3,2,4,7,1,6,5 while timer examples keep their verified order;
  - fix the step-cap message;
  - run user code in a Web Worker with a 2 s timeout.
- **Added:**
  - FLIP "travel" animation of chips between boxes;
  - a real SVG phase ring with an iteration counter;
  - CodeMirror editor with an Esc-to-leave rule (no keyboard trap);
  - clear toolbar: Step is primary, Play/Pause separate, Run only while editing;
  - correct ARIA tabs;
  - 375px layout;
  - SEO meta, OG and JSON-LD (`WebApplication` + `LearningResource`).
- **Removed** (after replacements work, each in its own commit): `index.html`, `engine.js`, `examples.js`, `test.js`. The tests move to `tests/`.

## Folder structure
```
astro.config.mjs        site + base for GitHub Pages, react, sitemap, tailwind vite plugin
src/content.config.ts   examples collection (zod schema)
src/content/examples/{browser,node}/*.md   frontmatter: title, slug, order, realNodeCheck, expected?, note?; body = code
src/data/ui.ts          UI strings · messages.ts (step-message builders) · rules.ts (cheat sheets) · site.ts (meta)
src/lib/engine/         transform.ts, promise.ts, runtime.ts, index.ts (simulate) · worker.ts
src/lib/motion.ts       durations/eases, mirrored in @theme
src/styles/global.css   @import "tailwindcss" + @theme tokens + @layer base   (owned by lead only)
src/components/         Section, Heading, Button, Card, Tag, Nav, Footer, CheatSheet (.astro)
src/components/visualizer/  Visualizer.tsx (island) + Toolbar, CodeEditor, ExplainCard, StackPanel,
                        QueuePanel, PhaseRing, ThreadPool, ConsolePanel (.tsx) + useFlip.ts, useSimulation.ts
src/layouts/Base.astro  meta, OG, JSON-LD, View Transitions, Lenis (content pages only)
src/pages/              index.astro, browser.astro, node.astro, 404.astro, styleguide.astro
public/                 favicon.svg, robots.txt, .nojekyll
tests/engine.test.ts    node:test, run via Node 26 type stripping; compares with real Node (no new test dep)
.github/workflows/deploy.yml   withastro/action
```

## Subagents and file ownership
- **Phase 2, in parallel:**
  - [content-strategist] owns `src/data/{ui,messages,rules,site}.ts`, `src/content/examples/**` and `copy-diff.md`.
  - [reference-researcher] owns `moodboard.md`; comparable tools are researched instead of competitors (not a business).
- **Phase 4:** lead owns `global.css` and `motion.ts`. One subagent builds base components plus `/styleguide`.
- **Phase 5, in order:**
  1. [engine-port] owns `src/lib/engine/**` and `tests/**`. It runs first; its gate is that all tests pass and match real Node.
  2. Then in parallel:
     - [visualizer-ui] owns `src/components/visualizer/**`.
     - [pages] owns `src/pages/**`, `src/layouts/**`, `src/components/*.astro` and `src/content.config.ts`.
     - [deploy-seo] owns `astro.config.mjs`, `public/**` and `.github/**`.
- **Phase 6:** read-only auditors; the lead applies fixes.

## Acceptance criteria
- `astro check`, `astro build` and `prettier --check .` finish with 0 errors and 0 warnings.
- `node --test tests/` passes: every `realNodeCheck` example matches real Node 26.
- Lighthouse mobile ≥ 95 on all 4 scores for `/`, `/browser/` and `/node/`. CLS 0. The island JS stays under 150 KiB gzip, with CodeMirror lazy-loaded.
- WCAG AA:
  - text contrast ≥ 4.5:1;
  - full keyboard use with no trap;
  - visible focus;
  - correct tabs pattern;
  - `prefers-reduced-motion` turns off travel animations, with all content still visible.
- No horizontal overflow at 375, 768 or 1440 px. `while(true)` in user code is stopped with a message, and the page stays responsive.
- No Russian text left anywhere; US spelling. Nothing from content-inventory.md is lost.

## Open item
- The **GitHub username and repository name** are needed for `site`/`base` in `astro.config.mjs` (for example `https://<user>.github.io/js-event-loop/`).
