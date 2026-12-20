# AUDIT — Event Loop Visualizer (Phase 0)

Date: 2026-12-20 · branch `redesign` · pre-redesign snapshot `f9394b3` on `main`.
Auditors (read-only, run in parallel): tech + SEO, content, performance + accessibility (Lighthouse), UX (Playwright screenshots).
The lead reviewed every finding; disputed points were checked against the code.

## Summary
A static single-page app with no build step and no dependencies:
- `index.html`: UI with inline CSS and script.
- `engine.js`: the simulator. It rewrites user code with regexes, runs it against fake runtime APIs and records a snapshot per step.
- `examples.js`: 18 examples.
- `test.js`: compares the simulator's console output with real Node and passes.

It loads instantly (Lighthouse Performance 100). The problems:
- The core Loupe idea, **a callback visibly travelling between boxes**, is not shown.
- Two keyboard blockers.
- Three engine messages or behaviors are wrong.
- The Node "phase ring" is not a ring.
- The layout breaks at 375px.
- All UI copy is in Russian and must be translated.

## Baseline metrics
| Metric | Mobile | Desktop |
|---|---|---|
| Lighthouse Performance | 100 | 100 |
| Accessibility | 96 | 96 |
| Best Practices | 96 (favicon 404) | 96 |
| SEO | 90 (no meta description) | 90 |
| LCP / CLS / TBT | 1.2 s / 0 / 0 ms | 0.3 s / 0 / 0 ms |
| INP | not measured (lab run; no field data, site not deployed) | — |
| Page weight | 81 KiB total: HTML 31.8, engine.js 39.5, examples.js 10.2; no images, fonts or third parties | — |
| `node test.js` | passes; 8 examples match real Node v26.11.1 | — |

## Keep (works well)
- The per-step explanation card. It is the strongest part of the UI.
- The highlighted code line stays in sync with the top stack frame.
- Step back and forward, the scrubber, ← → / Space keys.
- Color coding: sync, microtask, macrotask, I/O, render.
- Node tab: separate nextTick and Promise queues, and visible libuv thread-pool slots.
- Self-check against real Node, and every example from the book: 1‑2, 1‑5, async, `.then`, starvation.
- Zero runtime dependencies, instant load, works offline from `file://` (useful on stage).

## Problems by severity
**[Critical] [UX] · index.html (right column) · callbacks never "fly" stack → API → queue → stack; chips just appear · the main teaching idea is invisible, and viewers must diff frames.**
**[Critical] [UX] · index.html:140-148 · "▶ Run", "▶ step" and "⏵ play" sit side by side and look alike · a presenter hits the wrong one live.**
**[Critical] [A11y] · index.html:440 · Tab inside the editor always inserts spaces, so keyboard users can't leave it (keyboard trap, WCAG 2.1.2).**
**[Major] [A11y] · index.html:442-446 · Space on any button toggles playback instead of activating the button (WCAG 2.1.1).**
**[Major] [Correctness] · engine.js:487-492 · the Node "pending and close" example prints 'close' before 'error'; real Node prints them the other way round.**
**[Major] [Correctness] · engine.js:532,554,555 · in browser mode the error reads "setImmediate is not defined (Node.js has no …)": the wrong helper is used (`browserOnly` instead of `nodeOnly`).**
**[Major] [Correctness] · engine.js:387 · the note "nesting > 5 → 4 ms" also appears for negative or fractional delays, which involve no nesting.**
**[Major] [Robustness] · engine.js:710 · user code runs on the main thread via `new Function`. A `while(true)` freezes the tab, and the 900-step cap doesn't help · needs a Web Worker with a timeout.**
**[Major] [Correctness] · engine.js:82-101 · the regex-based transform doesn't handle:**
- **parameters with parentheses or destructuring;**
- **class methods and object-method shorthand;**
- **async arrows without `{}`.**

**Rewriting `await` to `yield` outside an async function produces a confusing SyntaxError.**
**[Major] [UX] · index.html:185-205 · the Node phase "ring" is a 3+3 grid. There is no close → timers arrow and no iteration marker, and the active phase is hard to see from a distance.**
**[Major] [UX] · projection · text is too small for a projector, and there is no presenter mode:**
- **titles are 12px muted grey;**
- **chips are 12px;**
- **code is 13px;**
- **empty queues use #4b5568 (2.3:1 contrast).**
**[Major] [UX] · tab switching · the previous highlight stays, the editor keeps its horizontal scroll, and the scrubber shows "0 / 0" with the thumb in the middle.**
**[Major] [A11y] · index.html:43 · the editor has `outline: none` and nothing replaces it (WCAG 2.4.7).**
**[Major] [A11y] · index.html:133-135 · `role="tab"` has no `aria-selected`, no `tabpanel` and no arrow-key support; `tablist` sits on a `<nav>`.**
**[Major] [A11y] · index.html:27,45,47 · contrast failures: #4b5568 at 2.3:1, the Run button at 4.25:1, code comments at 4.18:1.**
**[Major] [Mobile] · index.html:16,96 · at 375px the header and the phase ring overflow by about 16px, and the controls and the stack are never visible together.**
**[Major] [SEO] · index.html:3-7 · missing meta description, canonical, OG/Twitter tags and favicon. All meaningful content is rendered by JS. There is no robots.txt or sitemap, and the site has never been deployed.**
**[Major] [Language] · all files · UI copy, examples, step explanations, rules and docs are in Russian (`lang="ru"`) · everything must be translated to English.**
**[Minor] [Content] · index.html:209 · "Timers and sockets (OS kernel)": libuv keeps timers in its own min-heap, not in the kernel.**
**[Minor] [Content] · engine.js:537,246 · "nextTick runs before promises" needs two caveats: a nextTick queued from inside a promise callback waits until the promise queue drains, and in ES modules the order after the main script differs.**
**[Minor] [Content] · examples.js:148 · example 1‑5 shows the book's answer, but Node v26 prints 8,3,2,4,7,1,6,5. The code comment already says so.**
**[Minor] [Content] · examples.js:84 · in real browsers the order of setTimeout(0) and rAF is not guaranteed, and "every 16 ms" assumes 60 Hz.**
**[Minor] [Content] · engine.js:698 · any example longer than 900 steps gets reported as "starvation".**
**[Minor] [Content] · terminology is inconsistent:**
- **English titles (Call Stack, Microtask Queue) mixed with Russian ones (Микрозадачи, Пул потоков);**
- **"Event Loop", "event loop" and "loop" used interchangeably;**
- **pink means render in the JS tab and nextTick in the Node tab.**
**[Minor] [Content] · engine.js:423,315 · Russian plural errors (these strings will be rewritten in English anyway).**
**[Minor] [A11y] · several smaller issues:**
- **aria-live covers the whole card, which floods screen readers during autoplay;**
- **the play button has no aria-pressed;**
- **the code view and the console can't take focus;**
- **the decorative SVG has no aria-hidden.**
**[Minor] [UX] · layout:**
- **the stack is a tall, mostly empty column;**
- **the Event Loop indicator is tiny;**
- **the cheat sheet is open by default and fills half the screen;**
- **long code lines are clipped.**
**[Minor] [Tech] · test.js:32 · the starvation check is hard-coded to `EX.node[6]`, and `transform()` has no unit tests.**

Full reports: content-inventory.md, url-map.md. Screenshots: `/private/tmp/claude-501/s/053551004152/scratchpad/ux/`.

## Migration to the required stack
Versions checked on npm on 2026-12-20:
- astro 7.5.2
- @astrojs/react 7.1.10
- react 19.3.1
- gsap 3.15.1
- @gsap/react 2.1.2
- lenis 1.3.32
- tailwindcss / @tailwindcss/vite 4.3.5
- @astrojs/sitemap 3.7.8
- prettier-plugin-astro 1.1.2
- prettier-plugin-tailwindcss 0.8.1

| Part | Special handling | Risk | Plan |
|---|---|---|---|
| Simulator engine (`engine.js`, 720 lines) | Framework-agnostic and well tested. Port it to TypeScript as `src/lib/engine/`, keeping its behavior. | The port could introduce regressions. | Keep `test.js` as a Vitest/node test that compares with real Node. Port first, then fix the 3 engine bugs, each in its own commit. |
| Running user code | Move execution into a Web Worker with a timeout and a terminate button, so `while(true)` can't freeze the page. | Worker + `new Function` CSP; transferring snapshots. | Snapshots are plain JSON already, so `postMessage` is cheap. Static hosting needs no CSP change. |
| Visualizer UI | The only interactive part. It becomes **one React island** (`client:visible`) holding the editor, controls and panels. | A large island hurts INP and the 95+ mobile target. | Render the panels from snapshot data. Animate travelling chips with FLIP via `useGSAP` (transform/opacity only). Lazy-load the examples per tab. |
| Code editor | A plain `<textarea>` today. | A syntax-highlighting editor (CodeMirror) would add ~150 KiB. | Keep the textarea with an overlay highlight (no new dependency) unless you ask for more. Fix the Tab trap: Esc releases focus. |
| Examples (18) + step messages (~60 templates) | Hardcoded JS/Russian strings. | Translation could change the meaning of technical claims. | Move examples to a typed content collection (`src/content/examples/{browser,node}/*.md` with frontmatter `title`, `realNodeCheck`, `expected`). Put step messages in `src/data/messages.ts` (English). Every translation is marked in content-inventory.md. |
| Rules / cheat sheets | Static HTML. | — | Typed data in a content collection, rendered by `.astro` (no JS). Also crawlable text, which fixes the SEO gap. |
| Tabs | Client state only, no URLs. | — | Real routes: `/browser/` and `/node/` (English slugs). `/` becomes an intro page with crawlable text plus links. Optional deep links per example: `/node/?example=book-1-5`. |
| URLs | Only `/` exists, never deployed. | None (nothing to redirect). | `/` keeps working; `/index.html` is served by the host. |
| Fonts | None today (system font). | Font weight vs LCP. | `@fontsource-variable` for one sans and one mono, subset Latin, `font-display: swap`. |
| GSAP / ScrollTrigger / SplitText / Lenis | Required by the brief. The tool itself has little scrolling. | Smooth scroll fights the code editor and scrubber; it adds weight. | ScrollTrigger/SplitText only on the intro page. Lenis only on content pages and disabled on the visualizer. Everything off for `prefers-reduced-motion`. |
| Offline / `file://` use | Today it works without a server. `astro build` output with absolute paths won't run from `file://`. | Loss of the "run on stage without network" feature. | Document `npm run preview` / a deployed URL, or set `build.format` and relative paths. Decide in Phase 1. |
| Forms, backend, analytics, env vars | None exist. | — | Nothing to migrate. Analytics only if you ask. |

## Open questions (the brief is empty)
1. **Goal and audience:** a demo for a tech talk, or a public learning resource for developers? This drives how much intro/landing content to build.
2. **Hosting and domain:** GitHub Pages, Netlify, Vercel, Cloudflare? Is there a domain for canonical URLs and the sitemap?
3. **Spelling:** US or UK English? og:locale en_US or en_GB?
4. **Attribution:** show your name, and link to the book and to your AUTO1 presentation? Your full name appears in the presentation; I won't publish it without your OK.
5. **Analytics:** needed? Which one?
6. **Presenter mode** (large type, hidden editor and cheat sheet, `?present`): yes or no?
7. **Book example 1‑5:** keep the book's answer, or add a toggle "as in the book / as in Node v26"?
8. **Offline use:** must the built site still open from `file://` on stage?
9. **Editor:** keep the lightweight textarea, or accept CodeMirror (~150 KiB) for real syntax highlighting?
10. The Phase 3 brief asks for brand mood. Any 3 adjectives and sites you like or dislike? (The audit suggests keeping the dark, code-centric look.)
