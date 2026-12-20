# Moodboard: JS Event Loop Visualizer redesign

Research date: 2026-12-20. Pages were opened in a real browser (screenshots plus computed-style checks) unless the entry says otherwise. **[inferred]** marks my interpretation rather than something I saw.

---

## 1. Mood reference analysis: awwwards.com/richard-huynh-1

**Profile (observed):** the display name is "AcheronX.0577". The bio reads "a software engineer … really like WebGL and Motion Design". The profile has one submitted work and no awards. It links to the portfolio at acheronx0577.dev. The only Awwwards entry is **WhaleMix** (Nominee, Dec 13, 2026), tagged Clean, Minimal, Typography, Data Visualization, Interaction Design, React. Jury scores run 6.6–7.9.

### 1a. WhaleMix (whalemix.vercel.app), the featured site
- **Palette (computed styles):** a cool off-white background `#F6F8FF`, near-black navy text `#12182E` / `#0B1640`, electric cobalt `#1E3FD8` / `#2F49E0` as the only accent, slate grays `#56658F` / `#66708F`, and a hairline border `#D5DEEC`. In practice that is one saturated blue on a pale ground, plus a deep navy used as a "dark block".
- **Typography:** **Google Sans Flex** for display and body, **Google Sans Code** for mono. Headlines are very large, tightly tracked, sentence case, and run 4–5 lines. Labels, metadata and long technical paragraphs are set in small ALL-CAPS mono (e.g. "MBARI PACIFIC SOUND STUDY", spec paragraphs full of numbers).
- **Layout:** the hero is a full-bleed WebGL canvas (4 canvases on the page). It shows a blue whale rendered as a **halftone/dither-dot field** on white. A boxed nav card sits top-left, mono micro-labels sit in the corners, and a vertical tab is fixed to the right edge. Two hard-edged CTA blocks sit bottom-right (blue "See the data", navy "The project"). Below that is a 12-col editorial grid: a small mono label in the left column and a giant statement in the right columns. Next comes a **3-up card row with no gutters**, colored cobalt / navy / white. Each card has a `01 02 03` index, a pixel-art icon, a title, a short line of copy, and then real data at the bottom: a mono table, horizontal bar meters, a file list.
- **Motion signatures (observed mid-transition in screenshots):**
  - Mono labels **decode/scramble in** letter by letter ("PR J CT PROFILE" became "PROJECT PROFILE").
  - Big headlines **reveal line by line** through a mask, with lines clipped mid-rise.
  - A **giant marquee line** ("…under ocean noise, scored on…") scrolls horizontally, tied to scroll.
  - The hero dot-field drifts/morphs **[inferred: shader noise]**. Halftone fragments trail into the sections below.
  - A loader leaves a blue sliver on the left edge before the page paints.
- **Why it feels premium:** extreme restraint (one accent), confident type scale contrast (huge sans vs. tiny mono), real numbers presented as design material, square edges everywhere (no rounded "SaaS" cards), and motion that is mostly typographic rather than decorative.

### 1b. acheronx0577.dev (designer's portfolio)
- **Palette:** near-black `#040404`, white, white at 72% / 20% opacity, grays `#7A7A7A` / `#595959`. Monochrome. A subtle scanline/noise texture covers the background.
- **Typography:** fonts loaded include **Lazenby Comp Smooth** and **Kola** (wide, rounded sci-fi display faces, used for "ACHERONX.0577", "ABOUT", "PROJECTS") and **Geist Mono** for all UI text.
- **Layout / motion:** a boot-sequence loader with a 0–100% bar, and the counter glitches as it goes. HUD-style corner labels ("INITIATING", "PX-17", "PHASE 01 / SEQUENCE", "SIGNAL SCAN / 07 LAYERS"). A key–value readout table follows. "[ ENTER ARCHIVE ]" leads to /home, where huge display words sit next to dense mono lists. Project 001's thumbnail renders as **animated ASCII-character noise**. Projects are numbered `001 / 002 / 003`.
- **Takeaway:** the designer's handwriting is a *HUD / terminal / instrument-panel* aesthetic: mono-heavy, numbered, status-labeled, with glitch/decode text and generative fields. This fits an event-loop "machine" that you step through.

---

## 2. References

| # | Name | URL | Borrow | Avoid |
|---|------|-----|--------|-------|
| 1 | Lydia Hallie: *JavaScript Visualized: Event Loop* (2024 video lesson) | https://master.dev/tutorials/lydia-hallie/event-loop (frontendmasters.com redirects here) | The canonical mental model the audience already knows. Dark canvas, **each region gets its own neon outline color** (Call Stack orange, Web APIs purple, Task Queue pink, Microtask Queue green). Labels sit as **tabs on the box border**. Web APIs are shown as a grid of chips (fetch, setTimeout, URL, localStorage…). The code panel uses macOS traffic-light dots. | Only a video, not interactive. Its old 2019 DEV article and lydiahallie.com/blog/event-loop now return **404**. Rainbow-per-box gets loud when stacked with more regions (rAF, Node phases). |
| 2 | Bartosz Ciechanowski: *Moon* | https://ciechanow.ski/moon/ | Prose and interactive figures interleaved, with each figure driven by **one slider**. Inline words in the text are **colored to match the control they refer to** ("days", "hours", "figurine"). Pure black ground, very legible sans. | 3D realism and enormous page length. Not needed for a tool. |
| 3 | Sam Rose: *Load Balancing* | https://samwho.dev/load-balancing | Small colored dots **physically travel** across a peg/lane diagram. Simple, readable motion. Light/dark toggle. Built "bottom-up from the simplest example". | Serif headline and essay format. We are a tool, not a long read. |
| 4 | Sam Rose for Encore: *Queueing* | https://encore.dev/blog/queueing | Probably the closest motion analog. A "request" dot **travels** to a server, which **shrinks it clock-like** while processing. A **"Goals" checklist** of things to try. **Animation speed toggle (50–150%)**. Inline color tokens in prose match the dots. | Warm beige palette, off-brand for a dark talk. |
| 5 | Josh W. Comeau: *Making Sense of React Server Components* | https://www.joshwcomeau.com/react/server-components/ | Interactive **request/timeline diagrams with toggles** between strategies (CSR vs SSR). Before/after toggles. Copy-to-clipboard code blocks. Light/dark plus a sound toggle. *(Checked via fetch only; I did not take a screenshot.)* | Playful/whimsical tone and sound effects. Wrong for a speaker on stage. |
| 6 | Code Hike | https://codehike.org | **Code with highlighted line bands** next to a rendered result. The "scrollytelling code" pattern: a step changes which lines are emphasized. Clean, small mono. | Pastel light theme. |
| 7 | Linear (homepage) | https://linear.app | Premium dark product UI: near-black surfaces, hairline borders, small type. **Inter Variable + Berkeley Mono**. Pill buttons. The real app UI used as the hero. | Generic "SaaS dark" if copied wholesale. Light announcement bar at top. |
| 8 | Vercel Geist Design System | https://vercel.com/geist/introduction | **Geist Sans / Geist Mono** (also used by the mood designer), a high-contrast accessible color scale (gray, blue, purple, pink, red, amber, green, teal), and a calm docs grid. A good token base for Tailwind. | Too neutral alone. Needs the mood reference's attitude on top. |
| 9 | WhaleMix (mood ref) | https://whalemix.vercel.app | Mono decode labels, line-mask headline reveals, numbered gutterless cards, data-as-decoration (tables, bar meters), one-accent discipline. | Light ground (we need dark). Heavy WebGL hero would compete with the visualizer. |

---

## 3. Comparable tools

### Loupe (Philip Roberts): https://latentflip.com/loupe
- **Observed:** orange header. A code editor on the left (cream background) with **Save + Run / Pause / Resume**, a "Delay: 750ms" setting and "Simulate Renders". Panels on the right: **Call Stack**, **Web Apis**, a spinning orange loop icon, and **Callback Queue**. A small "Click me!" DOM sandbox under the editor. The running line is highlighted in salmon. Frames appear as plain bordered boxes containing code text. The help modal explains that it instruments the code with esprima and runs it in a web worker.
- **Strengths:** it runs *your real code*, including DOM click events. It is the canonical tool from the famous JSConf talk, so the audience trusts it.
- **Weak spots:** **no microtask queue / promises**, no rAF/render step, no Node. No step-back and no scrubbing. Dated 2014 look. Text-heavy frames are illegible on a projector. It plays in real time rather than as deterministic steps.
- **Our edge:** microtasks, rAF and Node phases. Deterministic step forward/back. Legible at projector scale. Keep the "callback moves between boxes" idea, but animate it properly.

### JS Visualizer 9000 (Andrew Dillon): https://www.jsv9000.app
- **Observed:** all-yellow Material cards. Editor on the left with an examples dropdown, RUN and SHARE. **Task Queue** and **Microtask Queue** as wide bars, then **Call Stack**. An **Event Loop** card lists 4 numbered steps (Evaluate Script → Run a Task → Run all Microtasks → Rerender). The active step expands to show an explanation. There is a STEP button and a fast-forward FAB. Queue items are white pills (logB, logC). `console.log` output appears as a **toast snackbar** top-right. The README says it is a React client with a separate server repo (~1.5k stars).
- **Strengths:** has microtasks. The **event-loop phase checklist with a per-step explanation** is the best teaching device in this group. Shareable code URLs. Example presets.
- **Weak spots:** **no Web APIs panel** (timers just appear in the queue). No step-back. Items jump between boxes instead of travelling. No visible console log, only transient toasts. Monochrome yellow means every region looks identical. No Node. Needs a server.
- **Our edge:** a persistent console, Web APIs with timer countdowns, travel animation, step-back/scrub, and a distinct color per region. Keep (and polish) the phase checklist with explanations.

### Node.js Event Loop Visualizer / nodeloops (vagostep): https://nodeloops.com
- **Observed:** a fork in the JSV9000 lineage ("based on work from PK & Andrew Dillon & Loupe"). Panels: Macrotask Queue, Microtask Queue, **Metrics** (Loop Count, Events, Events Waiting), Call Stack, an **Event Loop phase list** (Start, Timers, Pending Callbacks, Idle-Prepare, Poll, Check, Close Callbacks, Finish), a **Ticks & Rejections** list (Next Tick, Micro Tasks), and a terminal-style output panel. CommonJS/ESM toggle. Presets include Timeouts, Intervals, Crypto, File System, Immediate, Streams, Nested Ticks, Sockets, Http Server. Per the README it runs code on a server under a **modified Node.js fork**, and the welcome modal warns that "some repetitive Event Loop cycles may have been omitted".
- **Strengths:** the only tool here with real Node phases plus a separate nextTick vs. promise drain. Rich presets.
- **Weak spots:** phases are a **vertical list, not a loop/ring**. No libuv thread pool view. Busy dashboard layout. Depends on a server. A welcome modal blocks first use.
- **Our edge:** **phase ring** with a moving "cursor", explicit **thread pool** lanes, nextTick-before-promise drain made visible. Fully static on GitHub Pages (precomputed or simulated traces, no server).

### Flavio Copes: Event loop visualizer: https://flaviocopes.com/tools/event-loop/
- **Observed (fetch only):** presets, a code editor, Call stack / Microtask queue / Macrotask queue panels, Console output, and controls **Step back · Step forward · Run all · Reset**. States "Precomputed steps for teaching — not a live JS interpreter."
- **Strengths:** step back. Honest precomputed approach (the same strategy fits static hosting).
- **Weak spots:** no Web APIs or Node. Per the page text, steps do not show per-step explanations.
- **Our edge:** everything above, plus explanation per step.

### Static explainers (not interactive): Builder.io *Visual guide to Node.js event loop*
https://www.builder.io/blog/visual-guide-to-nodejs-event-loop uses a static diagram of "6 different queues" (timer, I/O, check, close, plus nextTick and Promise microtask queues). It is a good mental model to align our Node layout with. It is not animated.

---

## 4. Synthesis

### Design principles
1. **Instrument panel, not a dashboard.** Use the mood reference's HUD language: near-black ground, hairline borders, square corners, mono micro-labels with indices (`01 CALL STACK`, `02 WEB APIS` … and `T1 TIMERS → C6 CLOSE` for Node). Status readouts ("TICK 014 · PHASE POLL · MICROTASKS 2") replace decorative chrome.
2. **One accent per region, from one disciplined scale.** Lydia Hallie's color-per-box model is what learners already recognize, but draw from a single token scale (Geist-like) at equal lightness so it stays calm. Use neutral boxes with a colored *tab label + item chips*, not neon fills. Reserve one electric accent (WhaleMix cobalt) for "the thing executing now".
3. **Type contrast does the hierarchy.** Big sans (Geist Sans / Inter-class) for the one current explanation line. Mono (Geist Mono) for code, chips, labels and numbers. Test both at projector distance: chip text ≥ 16px at 1080p, code ≥ 18px in "talk mode".
4. **The code is the anchor.** Code Hike-style highlighted line band on the active line, synced to the step. Color tokens in code and in the explanation match the chip color (Ciechanowski/Encore inline color words), so "`logC`" is green everywhere at once.
5. **Every step is reversible and explained.** Step back/forward, a scrub timeline, keyboard (←/→/space) for presenters, a speed control (Encore's 50–150% toggle), and a JSV9000-style phase checklist where the active phase expands with one sentence of why.
6. **Motion is typographic and causal, never ambient.** Borrow WhaleMix's decode-in for labels and line-mask reveal for explanations. Motion only happens in response to a step. Respect `prefers-reduced-motion` (instant moves, color flash only).
7. **Static and honest.** Precomputed/simulated traces (as Flavio does) so it runs on GitHub Pages with no server. Name the scope in the UI ("simulated for these patterns") rather than pretending to be a real runtime.

### Motion ideas: a callback "travelling" between boxes (GSAP)
- **FLIP chip flight:** the callback is one persistent DOM chip (`setTimeout cb`) that measures its old and new rects and flies along a **curved path** (GSAP Flip, optionally MotionPath with an arc) from Web APIs to Task Queue to Call Stack. It keeps its identity color the whole way, so the eye tracks one object (Sam Rose/Encore dot travel). ~450–600 ms, `power3.inOut`. Queue siblings shift with a 40 ms stagger.
- **Leave a trace:** while flying, draw a 1px dotted path (stroke-dashoffset) that fades after landing, echoing WhaleMix's halftone trails. Good on stage: the audience sees *where it came from* even if they blinked.
- **Timer countdown in Web APIs:** the chip shows a radial/linear fill that depletes (Encore's clock-like shrink) before it is released to the queue. In Node, the same chip travels into the thread-pool lane, and a worker bar fills.
- **Stack push/pop with weight:** frames drop in from above with slight overshoot (`back.out(1.4)`) and pop by sliding up and fading. The executing frame gets the electric accent border.
- **Microtask drain as a burst:** when the stack empties, all microtask chips fly in sequence with a tight stagger (one after another, never parallel), so "drain *all* microtasks before the next task" reads physically. In Node, the nextTick queue drains first with its own color, then promises.
- **Node phase ring:** a cursor/needle rotates around the 6-segment ring (`rotation` tween, snapping per phase). The active segment lights up and its queue unfolds beside it. Between phases the needle pauses while the nextTick/microtask chips drain, which makes "microtasks run between every phase" visible.
- **Decode labels on entry:** when a chip lands, its label scrambles to its final text (WhaleMix style, ~250 ms, mono). The current-step sentence reveals through a line mask.
- **Console as receipt:** when a `console.log` runs, its line types into a persistent console panel and the source line in the code briefly flashes. This replaces JSV9000's disappearing toast.
