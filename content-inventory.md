# Content inventory (Phase 0)

The source of truth is the current files (`index.html`, `examples.js`, `engine.js`). Everything listed here must survive the rebuild, translated into English.
- There are no images, videos, links, CTAs, contacts, reviews or prices. The only graphic is a decorative inline SVG (the loop arrow).
- **Current language:** Russian (`lang="ru"`), with English technical terms. Every item marked **[RU→EN]** below is a draft translation (original → English). The content strategist refines these in Phase 2, and the final copy is approved by you.

## Meta and header
| Item | Original | English (draft) |
|---|---|---|
| `<title>` [RU→EN] | Event Loop — визуализатор (JS и Node.js) | Event Loop Visualizer — JavaScript & Node.js |
| H1 | Event Loop | Event Loop |
| H1 subtitle [RU→EN] | пошаговый визуализатор | step-by-step visualizer |
| Tab 1 [RU→EN] | JavaScript · браузер | Browser |
| Tab 2 | Node.js | Node.js |

## Toolbar
| Control | Original | English (draft) |
|---|---|---|
| Example select (aria) [RU→EN] | Пример | Example |
| Run [RU→EN] | ▶ Запустить · «Запустить код (Ctrl+Enter)» | Run · "Run code (Ctrl+Enter)" |
| Edit [RU→EN] | ✎ Редактировать | Edit |
| First [RU→EN] | ⏮ «В начало (Home)» | Restart (Home) |
| Prev [RU→EN] | ◀ «Шаг назад (←)» | Step back (←) |
| Play [RU→EN] | ⏸/⏵ «Пауза / продолжить (пробел)» | Play / Pause (Space) |
| Next [RU→EN] | ▶ «Шаг вперёд (→)» | Step forward (→) |
| Scrubber (aria) [RU→EN] | Шаг | Step |
| Speed [RU→EN] | скорость | Speed |

## Panels
| Item | Original | English (draft) |
|---|---|---|
| Code card [RU→EN] | Код · «нажмите «Запустить» или Ctrl+Enter» / «подсвечена выполняемая строка» | Code · "Press Run or Ctrl+Enter" / "The highlighted line is running" |
| Console [RU→EN] | Консоль · empty: «пока пусто» | Console · "Nothing logged yet" |
| Step kinds [RU→EN] | синхронно, микрозадача, макрозадача, I/O, рендер, фаза цикла, ожидание, готово, стоп | sync, microtask, macrotask, I/O, render, loop phase, waiting, done, stopped |
| Clock [RU→EN] | t = N мс · main · итерация N | t = N ms · main · iteration N |
| Intro message [RU→EN] | Выберите пример или напишите свой код… | Pick an example or write your own code, then press Run. Step with ← → or press Play. |
| Call Stack [RU→EN] | Call Stack · «один поток — одна вещь за раз» · empty «стек пуст» | Call Stack · "one thread, one thing at a time" · "Stack is empty" |
| Web APIs [RU→EN] | «таймеры и сеть работают вне JS-потока» | "Timers and network run outside the JS thread" |
| Event Loop line [RU→EN] | ждёт, пока опустеет стек / стек занят / простаивает / стек пуст → смотрит в очереди / всё выполнено | waiting for the stack to clear / stack busy / idle / stack empty → checking queues / all done |
| Microtask Queue [RU→EN] | «then / await / queueMicrotask — выполняются ВСЕ» | "then / await / queueMicrotask: ALL of them run" |
| Task Queue [RU→EN] | Task Queue · macrotask · «setTimeout, события, сеть — по ОДНОЙ за круг» | Task Queue (macrotasks) · "setTimeout, events, network: ONE per loop turn" |
| rAF → Render [RU→EN] | «~каждые 16 мс, если стек свободен» · Style → Layout → Paint | "About every 16 ms, if the stack is free" · Style → Layout → Paint |
| Node main box [RU→EN] | main: синхронный код модуля (до старта цикла) | main: the module's synchronous code (before the loop starts) |
| Phases [RU→EN] | ① timers «setTimeout / setInterval» · ② pending callbacks «отложенные системные ошибки (TCP)» · ③ idle, prepare «внутренняя фаза libuv — JS не выполняется» · ④ poll «I/O-колбэки (fs, сеть); здесь цикл ждёт» · ⑤ check «setImmediate» · ⑥ close callbacks «socket.on('close')» | timers: setTimeout / setInterval · pending callbacks: deferred system errors (TCP) · idle, prepare: internal to libuv, no JS runs · poll: I/O callbacks (fs, network); the loop waits here · check: setImmediate · close callbacks: socket.on('close') |
| Microtasks box [RU→EN] | Микрозадачи · «после КАЖДОГО колбэка любой фазы и после main» · «1. process.nextTick» · «2. Promise / queueMicrotask» | Microtasks · "after EVERY callback in any phase, and after main" · 1. process.nextTick · 2. Promise / queueMicrotask |
| libuv box [RU→EN] | «работает параллельно JS» · «Таймеры и сокеты (ядро ОС)» · «Пул потоков (fs, crypto, dns.lookup, zlib)» · «Ждут свободный поток» · «поток k · свободен» | "runs in parallel with JS" · "Timers (libuv heap) and sockets (OS)", fixing a factual error · "Thread pool (fs, crypto, dns.lookup, zlib)" · "Waiting for a free thread" · "thread k · free" |

## Cheat sheets [RU→EN]
**Browser:**
1. One thread, one stack.
2. Web APIs run outside JS and only *queue* callbacks.
3. One loop turn: run ONE task, then ALL microtasks, then rAF and render if a frame is due.
4. Microtask sources: then, catch, finally, the code after `await`, and `queueMicrotask`. An endless chain starves both timers and rendering.
5. An async function runs synchronously until its first `await`, and the code after `await` is always a microtask.
6. `setTimeout(fn, 0)` is a minimum delay. After 5 nesting levels it becomes at least 4 ms.
7. Resolving with a promise adds extra ticks.
8. "Don't starve the event loop": split long work into chunks or move it to a Web Worker.

Legend: sync, microtask, macrotask, I/O/network, render, stack frame.

**Node.js** (attributed to "Distributed Systems with Node.js" and the Node docs):
1. The whole module runs first, then nextTick, then promises, then the loop starts.
2. The phases have their own queues.
3. After every callback (Node ≥ 11), the whole nextTick queue runs, then the whole promise queue.
4. `setTimeout(fn, 0)` means 1 ms. Its order relative to setImmediate isn't guaranteed in main, but setImmediate always runs first inside an I/O callback.
5. A setImmediate scheduled from check runs in the next iteration. "Never break up work using process.nextTick()".
6. The poll phase waits for I/O or the next timer.
7. The thread pool has 4 threads by default and `UV_THREADPOOL_SIZE` can raise it to 1024. Networking doesn't use the pool.
8. Don't release Zalgo: deliver early errors with `process.nextTick(cb, err)`.
9. The process exits when nothing is pending. An uncaught exception or unhandled rejection crashes it.

**Simulator footnote:** virtual time (readFile 3 ms, pbkdf2 40 ms, fetch 30 ms, about 1 ms per Node iteration, 900-step cap), the list of supported APIs, and a warning about `while(true)`.

## Examples (examples.js) [RU→EN for titles, comments and log strings]
Expected output is unchanged; only the strings are translated.

**Browser:**
1. Basics: the call stack and setTimeout
2. Sync → microtasks → macrotasks
3. async/await: what really happens
4. Promise chains and nested microtasks
5. Book: the interview question (blocking the stack), example 1‑2 → B E A D C
6. requestAnimationFrame and rendering
7. fetch: network + promises
8. Nested setTimeout: 4 ms minimum
9. Starvation: endless microtasks

**Node.js:**
1. Book example 1‑5 → 8,3,2,1,4,7,6,5, with a note on Node v26
2. Book: async/await across phases → 2,1,4,3,6,8,5,7
3. Book: the same with `.then()`
4. process.nextTick vs Promise
5. setTimeout(0) vs setImmediate
6. The libuv thread pool (4 threads)
7. Book: starving the loop with nextTick
8. Book: setImmediate doesn't block the loop
9. All phases: pending and close

## Step explanations (engine.js) [RU→EN]
About 60 message templates, covering:
- stack push/pop;
- start of the script or module;
- console.log;
- errors (uncaught in browser vs crash in Node);
- browser microtask drain and the Node nextTick → promise drain;
- promise registration, settlement and thenable extra ticks;
- `await` pausing;
- timers (Node 1 ms coercion, browser 4 ms clamp);
- fetch, I/O, the thread pool, net;
- every phase (`PHASE_INFO`);
- poll waiting;
- render steps;
- blocking;
- the step-cap stop.

Phase 2 moves them to `src/data/messages.ts` in English. The originals remain in git history at `f9394b3`.

## Sources (must stay credited)
- Thomas Hunter II, *Distributed Systems with Node.js* (O'Reilly, 2020), chapter 1. Used for:
  - examples 1‑2 and 1‑5, async, `.then`, starvation and Zalgo;
  - the quotes "don't starve the event loop" and "never break up work using process.nextTick()".
- The Node.js docs and the HTML specification.
- The presentation "The Node.js Event Loop" (AUTO1). Used for the phases and for the thread-pool size of 4 by default, 1024 maximum.

The author's name is not shown in the UI today. Ask before showing it.

## Known content issues to fix during migration
See AUDIT.md (Correctness and Content):
- the order of close and error;
- the swapped "not defined" messages;
- the false nesting note;
- "timers in the OS kernel";
- the nextTick and ES-module caveats;
- the rAF order;
- terminology consistency;
- pink being used for two meanings.
