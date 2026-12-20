# CONCEPTS (Phase 3)

All three share the same structure and fix every audit problem:
- callbacks visibly travel between boxes;
- one clear primary Step control;
- a real Node phase ring;
- 375px layouts;
- AA contrast;
- reduced motion.

Each concept has a **light and a dark theme** with a toggle. It follows the system setting first and remembers your choice. Fonts are `@fontsource-variable` with full Latin support. Motion uses transform, opacity and clip-path only, and is disabled under `prefers-reduced-motion`.

---

## 1. Instrument
**Idea:** the event loop as a precision instrument panel. It follows your reference (WhaleMix) closely: one cobalt accent, off-white or deep navy, square corners, numbered regions (01 Stack, 02 Web APIs, 03 Microtasks…), big sans headings paired with tiny mono labels, and numbers used as design material (the clock, queue counts).
**Mood:** calm, exact, engineered. **Who it convinces:** developers who want clarity, and audiences in a talk (it reads well from far away).
**Palette:**
- Light: bg `#F6F8FF` · surface `#FFFFFF` · ink `#12182E` · muted `#4A5270` · line `#D5DAEE` · accent `#1E3FD8`
- Dark: bg `#0B0F1E` · surface `#121831` · ink `#E8ECFA` · muted `#9AA3C4` · line `#252D4D` · accent `#7B93FF`

Region hues stay the same in both themes (tuned per theme for AA): sync `#1E3FD8`, microtask `#7A3FD8`, macrotask `#D2600F`, nextTick `#C0267A`, I/O `#11845B`, render `#B0368C`.

**Fonts:** Geist Variable for UI and headings, Geist Mono Variable for code and labels.
**Signature motion: "the courier."** A callback is one chip for its whole life. On each step it flies along a curved path (stack → Web APIs → queue → stack) in about 450 ms, keeps its color, and leaves a short fading trail. It never just appears.
**Sections and animation:**
- `/` hero, then a 3-step "how it works", then two entry cards (Browser and Node), then the book credit. Hero labels scramble into place and the cards reveal line by line.
- `/browser/` and `/node/`: the visualizer first, then the cheat sheet. Here only the courier, the queue-drain sequence and the phase needle move.
**Hero, first 3 s:**
- 0–0.6 s: navy text resolves letter by letter: "The event loop, step by step."
- 0.6–1.8 s: a mini stack → queue diagram draws its outlines, and one chip makes a single courier trip.
- 1.8–3 s: the two CTA cards ("Browser", "Node.js") slide up 8 px and fade in, and the primary button pulses once.

**Improves on today:** makes the motion visible, gives a focal hierarchy (01–06 numbering), fixes contrast, and gives the brand one accent instead of six competing colors.
**Risks:** numbering and square corners can feel austere. The courier needs FLIP measurements across panels; the 3 data sources and the layout reflow must be handled.

---

## 2. Orbit
**Idea:** the loop itself is the centerpiece. A large ring sits in the middle of the screen. The call stack is the hub, and queues are tracks feeding into the ring. In Node, the ring is split into the 6 phases and a needle sweeps around it. Callbacks ride the ring like trains.
**Mood:** playful, kinetic, memorable. **Who it convinces:** beginners, and conference audiences ("the talk with the spinning loop").
**Palette:**
- Light: bg `#FBF7F0` (warm paper) · surface `#FFFFFF` · ink `#1B1724` · accent `#5B3DF5`
- Dark: bg `#0E0B16` · surface `#17121F` · ink `#F1ECF8` · accent `#9C88FF`

Each phase has its own hue around the ring: teal → amber → coral → violet.

**Fonts:** Space Grotesk Variable plus JetBrains Mono Variable.
**Signature motion: "the needle."** The phase needle rotates to the active phase with spring easing. Chips orbit along the ring to reach the hub.
**Sections:** the same pages as concept 1. The visualizer is ring-first, and the code panel sits in a side drawer on desktop and a bottom sheet on mobile.
**Hero, first 3 s:** the ring draws itself clockwise (clip-path), the needle completes one full lap, and the title "Watch the loop go round" lands as the needle stops on "poll".
**Improves on today:** the most visual explanation of "loop" and phases.
**Risks:** the ring takes space from code and console; on mobile the ring and code can't both be visible; the browser view (which has no phases) fits the ring metaphor less well; it is the most engineering work.

---

## 3. Timeline
**Idea:** add the missing dimension, time. Under the familiar boxes, a swimlane timeline (like Figure 1‑1 in the book) shows each call stack as a block on a time axis. Lanes show the main thread, timers, the thread pool and render. A cursor sweeps across the timeline as you step, so blocking (`blockFor(500)`) becomes a visibly long bar.
**Mood:** editorial, analytical, like a profiler or Chrome DevTools. **Who it convinces:** experienced developers and performance-minded engineers.
**Palette:**
- Light: bg `#FFFFFF` · ink `#111111` · muted `#5C5C5C` · line `#E6E6E6` · accent `#E8541C` (signal orange)
- Dark: bg `#111111` · ink `#F2F2F2` · muted `#A3A3A3` · line `#2A2A2A` · accent `#FF7A45`

**Fonts:** IBM Plex Sans Variable plus IBM Plex Mono.
**Signature motion: "the sweep."** The time cursor glides along the axis, and blocks grow in width as they execute.
**Sections:** the same pages, plus a timeline strip under every visualizer.
**Hero, first 3 s:** three lanes draw left to right, a long orange block grows on the main lane ("500 ms blocked"), and the title "Where did the time go?" appears.
**Improves on today:** it is the only concept that shows *duration* and blocking, which the book stresses.
**Risks:** a new visual language to learn; the timeline needs its own data model from the engine (start and end times per frame); it competes for vertical space.

---

## Recommendation
**Concept 1, Instrument, plus Timeline's strip as a slim, collapsible lane under the toolbar.**
- It is closest to your reference and reads best on a projector.
- It is the least risky way to deliver the courier motion.
- The thin timeline adds the "time and blocking" insight without taking over the layout.
