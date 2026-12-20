# Copy diff: RU → EN (Phase 2)

Sources: `index.html`, `examples.js` and `engine.js` at `f9394b3`. New copy lives in `src/data/{ui,messages,rules,site}.ts` and `src/content/examples/**`.
Change types: **translation** (same meaning), **rewrite** (same facts, new wording or new UI model), **factual fix** (the claim changed).
Terminology used everywhere: event loop (lowercase in prose), call stack, task queue (macrotasks), microtask queue, nextTick queue, thread pool, and Node.js phase names as in the Node docs (timers, pending callbacks, idle, prepare, poll, check, close callbacks).

## 1. Meta and header (`ui.ts` → `header`, `site.ts`)
| Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|
| `<html lang="ru">` | `lang: 'en'`, `locale: 'en_US'` | rewrite | US English decided |
| Event Loop — визуализатор (JS и Node.js) | Event Loop Visualizer: JavaScript in the Browser and Node.js | rewrite | `/` title; per-page titles added in `site.ts` |
| Event Loop | Event Loop | — | H1 unchanged |
| пошаговый визуализатор | step-by-step visualizer | translation | |
| JavaScript · браузер | Browser | rewrite | Shorter tab; route is `/browser/` |
| Node.js | Node.js | — | |
| (none) | meta description, OG title/description for `/`, `/browser/`, `/node/`, `/404` | new | SEO gap from AUDIT |
| (none) | Home intro copy (344 words), nav, 404 copy, book credit | new | Credit by title and author only, no links |

## 2. Toolbar (`ui.ts` → `toolbar`, `editor`)
| Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|
| Пример (aria) | Example / "Choose an example" | translation | |
| ▶ Запустить · «Запустить код (Ctrl+Enter)» | Run · "Run the code (Ctrl/Cmd+Enter)" | rewrite | Run is visible only while editing; Cmd added for macOS |
| ✎ Редактировать · «Редактировать код» | Edit · "Edit the code" | translation | |
| ⏮ «В начало (Home)» / aria «В начало» | Restart · "Back to the first step (Home)" | rewrite | Text label instead of icon only |
| ◀ «Шаг назад (←)» / aria «Шаг назад» | Back · "Step back (←)" | translation | |
| ⏸/⏵ «Пауза / продолжить (пробел)» / aria «Пауза или продолжить» | Play / Pause · "Play (Space)" / "Pause (Space)" | rewrite | Two states instead of one combined label (enables aria-pressed or label swap) |
| ▶ «Шаг вперёд (→)» / aria «Шаг вперёд» | Step · "Step forward (→)" | rewrite | Step is now the primary button |
| Шаг (scrubber aria) | Step; valueText "Step N of M" | translation + new | aria-valuetext added |
| скорость / aria «Скорость» | Speed / "Playback speed", ends "Slow" / "Fast" | translation + new | |
| Редактор кода (aria) | Code editor | translation | |
| (none) | Press Esc, then Tab to leave the editor | new | Fixes keyboard trap (WCAG 2.1.2) |

## 3. Panels, empty states, indicator (`ui.ts` → `panels`, `phases`, `loopIndicator`, `clock`, `stepKinds`, `intro`)
| Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|
| Код | Code | translation | |
| нажмите «Запустить» или Ctrl+Enter | Press Run or Ctrl/Cmd+Enter | translation | |
| подсвечена выполняемая строка | The highlighted line is running | translation | |
| Консоль · пока пусто | Console · Nothing logged yet | translation | |
| Call Stack · один поток — одна вещь за раз · стек пуст | Call stack · One thread, one thing at a time · The call stack is empty | translation | Sentence case for consistency |
| Web APIs · таймеры и сеть работают вне JS-потока | Web APIs · Timers and network run outside the JS thread | translation | |
| Microtask Queue · then / await / queueMicrotask — выполняются ВСЕ | Microtask queue · then / await / queueMicrotask: ALL of them run | translation | |
| Task Queue · macrotask · setTimeout, события, сеть — по ОДНОЙ за круг | Task queue (macrotasks) · setTimeout, events, network: ONE per loop turn | translation | Standard term |
| requestAnimationFrame → Render · ~каждые 16 мс, если стек свободен | … · About every 16 ms at 60 Hz, if the call stack is free | factual fix | 16 ms assumes 60 Hz (AUDIT) |
| Style → Layout → Paint | Style → Layout → Paint | — | |
| пусто (queue empty) | empty | translation | |
| main: синхронный код модуля (до старта цикла) | main · The module's synchronous code (before the event loop starts) | translation | Split into title + subtitle |
| ① timers · setTimeout / setInterval | timers · setTimeout / setInterval | — | Numbers left to the ring design |
| ② pending callbacks · отложенные системные ошибки (TCP) | pending callbacks · Deferred system errors (TCP) | translation | |
| ③ idle, prepare · внутренняя фаза libuv — JS не выполняется | idle, prepare · Internal to libuv; no JS runs | translation | |
| ④ poll · I/O-колбэки (fs, сеть); здесь цикл ждёт | poll · I/O callbacks (fs, network); the event loop waits here | translation | |
| ⑤ check · setImmediate | check · setImmediate | — | |
| ⑥ close callbacks · socket.on('close') | close callbacks · socket.on('close') | — | |
| Микрозадачи · после КАЖДОГО колбэка любой фазы и после main | Microtasks · After EVERY callback in any phase, and after main | translation | |
| 1. process.nextTick | 1. nextTick queue | rewrite | Consistent term |
| 2. Promise / queueMicrotask | 2. Promise / queueMicrotask | — | |
| libuv · работает параллельно JS | libuv · Runs in parallel with JS | translation | |
| Таймеры и сокеты (ядро ОС) | Timers (libuv heap) and sockets (OS) | factual fix | libuv keeps timers in its own min-heap, not in the kernel |
| Пул потоков (fs, crypto, dns.lookup, zlib) | Thread pool (fs, crypto, dns.lookup, zlib) | translation | |
| Пул потоков: N поток/потока/потоков (…) | Thread pool: N thread/threads (…) | translation | Builder `threadPoolSized(n)` |
| Ждут свободный поток | Waiting for a free thread | translation | |
| поток k · свободен / поток k · info / ещё N | thread k · free / thread k · info / N more | translation | |
| (none) | Node.js event loop phases (aria), Iteration N | new | For the SVG phase ring |
| готов, синхронно, микрозадача, макрозадача, I/O, рендер, фаза цикла, ожидание, готово, стоп | ready, sync, microtask, macrotask, I/O, render, loop phase, waiting, done, stopped | translation | |
| t = N мс · main · итерация N | t = N ms · main · iteration N | translation | `clock.format()` |
| Event Loop: ждёт, пока опустеет стек | Event loop: waiting for the call stack to clear | translation | |
| Event Loop ждёт: стек занят | Event loop is waiting: the call stack is busy | translation | |
| Event Loop простаивает | Event loop is idle | translation | |
| Event Loop: стек пуст → смотрит в очереди | Event loop: the call stack is empty → checking the queues | translation | |
| Event Loop: всё выполнено | Event loop: all done | translation | |
| Выберите пример или напишите свой код и нажмите «Запустить». Потом шагайте стрелками ← → или включите автопроигрывание. | Pick an example or write your own code, then press Run. Step with ← → or press Play. | translation | |
| Браузер: смотрите, как код идёт через стек, Web APIs, очередь задач и очередь микрозадач. Нажмите «Запустить». | Browser: watch code move through the call stack, Web APIs, the task queue and the microtask queue. Press Step to begin. | rewrite | "Run" → "Step": Run is hidden outside edit mode |
| Node.js: смотрите, как колбэки проходят фазы цикла и как между ними выполняются nextTick и промисы. Нажмите «Запустить». | Node.js: watch callbacks move through the event loop phases, with the nextTick and promise queues running in between. Press Step to begin. | rewrite | Same reason |

## 4. Footnote (`ui.ts` → `footnote`)
| Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|
| Это симулятор с виртуальным временем: fs.readFile длится 3 мс, crypto.pbkdf2 40 мс, fetch 30 мс, одна итерация цикла Node ≈ 1 мс, лимит 900 шагов. | This is a simulator with virtual time: fs.readFile takes 3 ms, crypto.pbkdf2 40 ms, fetch 30 ms, one Node.js loop iteration about 1 ms, and a run stops after 900 steps. | translation | Numbers are parameters (`SIM_DEFAULTS`) so the engine port can update them |
| Поддерживаются … и blockFor(ms) (имитация тяжёлой синхронной работы). | Supported: … and `blockFor(ms)` (simulates heavy synchronous work). | translation | Same API list |
| Код не должен содержать бесконечный while: его не остановить. | Don't write an endless `while` loop: it can't be stopped. | translation | See gaps: the Worker timeout will change this |

## 5. Cheat sheets and legends (`rules.ts`)
| Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|
| Правила браузерного event loop — шпаргалка | Browser event loop rules: cheat sheet | translation | |
| Один поток, один стек. Пока в стеке что-то есть… | One thread, one call stack. While anything is on the call stack, no callback can run and the page cannot repaint. | translation | |
| Web APIs (таймеры, сеть, DOM-события) работают вне JS… | Web APIs run outside JS. Timers, network and DOM events … the callback only joins a queue. | translation | |
| Один круг цикла: взять одну задачу → все микрозадачи → rAF → рендер | One loop turn. Take one task (macrotask) → run all microtasks → if a frame is due: rAF callbacks → render → next turn. | translation | |
| Микрозадачи: then/catch/finally, продолжение после await, queueMicrotask… «морит голодом» | Microtasks. … an endless chain starves both timers and rendering. | translation | |
| async-функция работает синхронно до первого await… даже для await null | An async function runs synchronously until its first `await`. The code after `await` always runs as a microtask, even for `await null`. | translation | |
| setTimeout(fn, 0) задаёт минимальную задержку… 4 мс | `setTimeout(fn, 0)` sets a minimum delay. … After 5 levels of nesting, the browser raises it to 4 ms. | translation | |
| Если промис разрешается другим промисом… лишние тики | Resolving with a promise adds extra ticks. … | translation | |
| Долгий синхронный код (книга: «don't starve the event loop»)… Web Worker | Don’t starve the event loop. Long synchronous code … Web Worker. | translation | Quote kept |
| Legend: синхронно, микрозадача, макрозадача, I/O, сеть, рендер, кадр стека | sync, microtask, macrotask, I/O, network, render, stack frame | translation | |
| Правила event loop в Node.js — шпаргалка (по книге «Distributed Systems with Node.js» и докам Node) | Node.js event loop rules: cheat sheet · Based on the book “Distributed Systems with Node.js” by Thomas Hunter II and the Node.js docs | translation | Author name added (allowed); no links |
| Сначала весь синхронный код модуля, затем очереди nextTick и промисов… | The whole module runs first. Then the nextTick queue, then the promise queue … ES modules differ: … | factual fix | ES module caveat added |
| Фазы по кругу: timers → pending → idle/prepare → poll → check → close… | Phases go in a circle. timers → pending callbacks → idle, prepare → poll → check → close callbacks. … | translation | Doc phase names |
| После каждого колбэка (Node ≥ 11)… nextTick приоритетнее промисов. | After every callback (Node.js ≥ 11), … with one exception: a nextTick queued from inside a promise callback waits until the promise queue drains. | factual fix | Caveat added |
| setTimeout(fn, 0) в Node означает 1 мс… | `setTimeout(fn, 0)` means 1 ms in Node.js. … | translation | |
| setImmediate, вызванный в фазе check… «never break up work using process.nextTick()» | `setImmediate` called in the check phase goes to the next iteration, … | translation | Quote kept |
| poll: если колбэков нет… | poll waits. … | translation | |
| Пул потоков libuv… 4 потока, UV_THREADPOOL_SIZE до 1024. Сеть… без пула. | The libuv thread pool … 4 threads by default, up to 1024 … not the thread pool. | translation | |
| Не выпускайте Zalgo… process.nextTick(cb, err) | Don’t release Zalgo. … | translation | |
| Процесс завершается, когда… | The process exits when … | translation | |
| Legend: nextTick, промис, колбэк фазы, libuv / I/O, активная фаза, кадр стека | nextTick, promise, phase callback, libuv / I/O, active phase, stack frame | translation | nextTick now has its own color token `nexttick` (pink was also "render") |
| `<b>…</b>`, `<i>…</i>` emphasis | plain text; only inline `code` | rewrite | Body format is backticks only |

## 6. Examples: titles, comments, strings (`src/content/examples/**`)
### Browser
| # | Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|---|
| 1 | Основы: стек вызовов и setTimeout | Basics: the call stack and setTimeout | translation | slug `call-stack-and-settimeout` |
| 1 | 'таймер 0 мс — но только после всего синхронного кода' / 'конец скрипта' | '0 ms timer, but only after all the synchronous code' / 'end of script' | translation | |
| 2 | Синхронный код → микрозадачи → макрозадачи | Sync code → microtasks → macrotasks | translation | slug `sync-micro-macro` |
| 2 | '1: синхронно' / '2: синхронно' | '1: sync' / '2: sync' | translation | English strings kept as is |
| 3 | async / await — что на самом деле происходит | async/await: what really happens | translation | slug `async-await` |
| 3 | '2: load() стартует синхронно!' / '4: всё после await — это микрозадача' / '1: старт' / '5: таймер' / '3: load() вернула промис, идём дальше' | '2: load() starts synchronously!' / '4: everything after await is a microtask' / '1: start' / '5: timer' / '3: load() returned a promise; moving on' | translation | |
| 4 | Цепочка промисов и вложенные микрозадачи | Promise chains and nested microtasks | translation | slug `promise-chains` |
| 4 | 'вложенный then' | 'nested then' | translation | |
| 5 | Книга: вопрос с собеседования (блокировка стека) | Book: the interview question (blocking the stack) | translation | slug `book-1-2-blocking` |
| 5 | // Пример 1-2, «Distributed Systems with Node.js». // Какой порядок и через сколько мс? | // Example 1-2 from "Distributed Systems with Node.js". // What order, and after how many ms? | translation | Book citation kept |
| 5 | // В книге тут цикл while на ~500 мс. // blockFor(ms) — имитация тяжёлой синхронной работы | // The book uses a while loop of about 500 ms here. // blockFor(ms) simulates heavy synchronous work | translation | |
| 5 | // Ответ: B (1мс) E (501) A D C (~502) — таймер = МИНИМАЛЬНАЯ задержка | // Answer: B (1 ms), E (501), A D C (~502). A timer sets a MINIMUM delay | translation | |
| 6 | requestAnimationFrame и рендеринг | requestAnimationFrame and rendering | translation | slug `raf-and-rendering` |
| 6 | 'rAF — прямо перед отрисовкой кадра' / 'микрозадача внутри rAF' | 'rAF: right before the frame is painted' / 'microtask inside rAF' | translation | |
| 6 | (none) | // In real browsers, the order of setTimeout(0) and rAF is not guaranteed. | factual fix | New comment (AUDIT); no `expected` for this reason |
| 7 | fetch: сеть + промисы | fetch: network + promises | translation | slug `fetch-network` |
| 7 | 'отправляем запрос' / 'получили' / 'таймер 10 мс' / 'запрос в полёте, стек свободен' | 'sending the request' / 'got' / '10 ms timer' / 'request in flight; the stack is free' | translation | |
| 8 | Вложенные setTimeout: минимум 4 мс | Nested setTimeout: the 4 ms minimum | translation | slug `nested-settimeout-clamp` |
| 8 | // По спецификации HTML после 5 уровней вложенности // setTimeout(fn, 0) получает минимум 4 мс | // Per the HTML spec, after 5 nesting levels // setTimeout(fn, 0) gets at least 4 ms | translation | |
| 8 | 'уровень ' … ' мс' | 'level ' … ' ms' | translation | |
| 9 | Голодание: бесконечные микрозадачи | Starvation: endless microtasks | translation | slug `microtask-starvation` |
| 9 | // Микрозадачи выполняются, пока очередь не опустеет. // Если каждая добавляет новую — до таймера и рендера дело не дойдёт. | // Microtasks run until the queue is empty. // If each one queues another, timers and rendering never get a turn. | translation | |
| 9 | 'я никогда не выполнюсь' | 'I will never run' | translation | |

### Node.js
| # | Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|---|
| 1 | Книга: пример 1-5 (event-loop-phases.js) | Book: example 1-5 (event-loop-phases.js) | translation | slug `book-1-5` |
| 1 | // Ответ из книги: 8, 3, 2, 1, 4, 7, 6, 5 — так и в симуляторе (чтение файла дольше, чем первый круг цикла). // Node v26 на быстром диске печатает 8, 3, 2, 4, 7, 1, 6, 5: файл готов уже к первой фазе poll, и 4 обгоняет setImmediate(1). // Вывод: порядок I/O … зависит от времени I/O. | // Node.js 26 prints: 8, 3, 2, 4, 7, 1, 6, 5 // The file is already read by the first poll phase, so 4 runs before setImmediate(1). // The book printed 8, 3, 2, 1, 4, 7, 6, 5: on older setups the file read finished later. // Takeaway: where an I/O callback lands relative to other phases depends on I/O timing. | factual fix | Node.js 26 order is now the answer (`expected`); verified with real Node v26.11.1 |
| 2 | Книга: async/await между фазами | Book: async/await across phases | translation | slug `book-async-await-phases` |
| 2 | // Ответ из книги: 2, 1, 4, 3, 6, 8, 5, 7 | // The book's answer: 2, 1, 4, 3, 6, 8, 5, 7 | translation | |
| 3 | Книга: то же самое через .then() | Book: the same with .then() | translation | slug `book-then-chain` |
| 3 | // Ответ из книги: 2, 1, 4, 3, 6, 8, 5, 7 | // The book's answer: 2, 1, 4, 3, 6, 8, 5, 7 | translation | |
| 4 | process.nextTick против Promise | process.nextTick vs Promise | translation | slug `nexttick-vs-promise` |
| 4 | 'nextTick изнутри промиса' / 'promise изнутри nextTick' | 'nextTick from inside a promise' / 'promise from inside nextTick' | translation | |
| 5 | setTimeout(0) против setImmediate | setTimeout(0) vs setImmediate | translation | slug `settimeout-vs-setimmediate` |
| 5 | // В главном модуле порядок НЕ гарантирован: таймер 0 → 1 мс… Здесь машина «быстрая». | // In the main module, the order is NOT guaranteed: a 0 ms timer becomes 1 ms, … Here the machine is "fast". | translation | |
| 5 | // Внутри I/O-колбэка порядок ГАРАНТИРОВАН: после poll всегда идёт check, а timers — только на следующем круге | // Inside an I/O callback, the order IS guaranteed: check always follows poll, and timers come only in the next iteration | translation | |
| 6 | Пул потоков libuv (4 потока) | The libuv thread pool (4 threads) | translation | slug `thread-pool` |
| 6 | // fs, crypto, dns.lookup, zlib идут в пул потоков libuv. // По умолчанию 4 потока (максимум 1024). // Попробуйте раскомментировать строку ниже: | // fs, crypto, dns.lookup and zlib use the libuv thread pool. // It has 4 threads by default (1024 max). // Try uncommenting the line below: | translation | |
| 6 | 'hash ' + i + ': ' + … + ' мс' | … + ' ms' | translation | |
| 7 | Книга: голодание через nextTick | Book: starving the loop with nextTick | translation | slug `book-nexttick-starvation` |
| 7 | // Очередь nextTick никогда не опустеет → цикл застрянет в одной фазе. / // setInterval никогда не выполнится | // The nextTick queue never empties, so the loop gets stuck in one phase. / // setInterval never runs | translation | Book quote kept |
| 8 | Книга: setImmediate не блокирует цикл | Book: setImmediate does not block the loop | translation | slug `book-setimmediate-loop` |
| 8 | // setImmediate внутри фазы check попадает в СЛЕДУЮЩУЮ итерацию, поэтому между ними успевают выполняться таймеры и I/O. | // A setImmediate scheduled during the check phase goes to the NEXT iteration, so timers and I/O get to run in between. | translation | |
| 8 | 'hi после ' + ticks + ' итераций setImmediate' | 'hi after ' + ticks + ' setImmediate iterations' | translation | |
| 9 | Все фазы: pending и close | All phases: pending and close | translation | slug `pending-and-close` |
| 9 | // Модель из книги/доков: ошибка TCP → pending, 'close' → close. (В реальном Node ошибка connect часто приходит в poll; pending нужен для системных ошибок, которые ОС откладывает.) | // Model from the book and the docs: a TCP error → pending, 'close' → close. (In real Node, a connect error often arrives in poll; pending is for system errors that the OS defers.) | translation | |
| 9 | // порт 1 никто не слушает / 'close: сокет закрыт' / 'poll: файл прочитан' | // nobody listens on port 1 / 'close: socket closed' / 'poll: file read' | translation | |

All 18 translated examples were run through the current simulator: same number of console lines as the originals, and every `realNodeCheck` example still matches real Node v26.11.1.

## 7. Step messages (`messages.ts`)
### frames
| Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|
| Вызов X → новый кадр на вершине стека | X is called → a new frame goes on top of the call stack | translation | `frames.call` |
| X вернула управление → кадр снят со стека. Стек пуст | X returns → its frame leaves the call stack. The call stack is empty | translation | `frames.returned`; fallback "The function" for 'функция' |
| «X» выполнен → кадр снят, стек пуст | "X" finished → its frame leaves the call stack. The call stack is empty | translation | `frames.callbackDone` |
| main (модуль) / script (глобальный код) | main (module) / script (global code) | translation | frame labels |

### program
| Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|
| Node.js запускает модуль: весь синхронный код выполняется на стеке ДО старта event loop | Node.js runs the module: all synchronous code runs on the call stack BEFORE the event loop starts | translation | |
| Браузер запускает скрипт: глобальный код — первая задача (macrotask) на стеке | The browser runs the script: the global code is the first task (macrotask) on the call stack | translation | |
| Синхронный код закончился → стек пуст | The synchronous code is done → the call stack is empty | translation | |
| Стартует event loop. Порядок фаз: timers → pending → (idle/prepare) → poll → check → close | The event loop starts. Phase order: timers → pending callbacks → (idle, prepare) → poll → check → close callbacks | translation | Doc phase names |
| Ошибка в коде: … | Error in your code: … | translation | |

### errors
| Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|
| не найдена закрывающая скобка } | missing closing brace } | translation | |
| Необработанная ошибка: E. В Node.js это роняет процесс (exit code 1) | Uncaught error: E. In Node.js this crashes the process (exit code 1) | translation | |
| Необработанная ошибка: E. Браузер пишет её в консоль, а цикл событий продолжает работу | Uncaught error: E. The browser logs it to the console, and the event loop keeps running | translation | |
| X is not defined (в Node.js нет X) | X is not defined (Node.js doesn't have X) | translation | `browserOnlyApi`; engine must call the right builder (AUDIT bug) |
| X is not defined (это API Node.js, в браузере его нет) | X is not defined (it's a Node.js API; browsers don't have it) | translation | `nodeOnlyApi` |
| Cannot find module 'X' (в симуляторе есть: fs, crypto, net) | Cannot find module 'X' (the simulator supports fs, crypto and net) | translation | |

### console
| Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|
| console.log выполняется синхронно → в консоли «T» | console.log runs synchronously → prints "T" | translation | |

### microtasks
| Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|
| Стек пуст → Event Loop выполняет ВСЕ микрозадачи, пока очередь не опустеет (даже добавленные по ходу) | The call stack is empty → the event loop runs ALL microtasks until the microtask queue is empty, including ones added along the way | translation | |
| Микрозадача «X» → на стек | Microtask "X" → onto the call stack | translation | |
| Колбэк закончился → Node опустошает микрозадачи: сначала ВСЯ очередь process.nextTick, затем ВСЯ очередь промисов | The callback is done → Node drains the microtasks: first the WHOLE nextTick queue, then the WHOLE promise queue | translation | |
| process.nextTick: «X» → на стек (у nextTick наивысший приоритет) | process.nextTick: "X" → onto the call stack (nextTick callbacks go first) | rewrite | "highest priority" softened; see caveat |
| Микрозадача промиса: «X» → на стек | Promise microtask: "X" → onto the call stack | translation | |
| queueMicrotask → колбэк сразу в очередь микрозадач (туда же, где промисы) | queueMicrotask → the callback goes straight to the microtask queue (the same queue promises use) | translation | |
| process.nextTick → очередь nextTick. Выполнится, как только закончится текущий колбэк, РАНЬШЕ промисов | `nextTickQueued(false)`: same text in English; `nextTickQueued(true)`: "…It was queued from inside a promise callback, so it waits until the promise queue drains" | factual fix | Engine passes `insidePromise` |

### promises
| Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|
| Promise.all: элемент готов | Promise.all: item ready | translation | chip label |
| (без обработчика) | (no handler) | translation | |
| resolve(thenable) — лишний тик | resolve(thenable): extra tick | translation | |
| X (пробрасывает значение/ошибку) | X (passes the value/error through) | translation | |
| X: продолжение после await | X: continuation after await | translation | |
| .m() регистрирует обработчик. Промис ещё pending — обработчик ждёт, в очередь пока ничего не попадает | .m() registers a handler. The promise is still pending, so the handler waits and nothing is queued yet | translation | |
| .m() на уже выполненном/отклонённом промисе → обработчик сразу ставится в очередь микрозадач | .m() on an already fulfilled/rejected promise → the handler goes straight to the microtask queue | translation | |
| Промис выполнен (fulfilled)/отклонён (rejected) → N обработчик(ов) уходят в очередь микрозадач | The promise is fulfilled/rejected → N handler(s) go to the microtask queue | translation | Real plural (fixes AUDIT plural issue) |
| Промис разрешён другим промисом (thenable) → спецификация добавляет лишнюю микрозадачу, чтобы «распаковать» его | The promise was resolved with another promise (a thenable) → the spec adds an extra microtask to unwrap it | translation | |
| await → X ставится на паузу и уходит со стека. Её продолжение станет микрозадачей, когда ожидаемое значение будет готово | await → X pauses and leaves the call stack. Its continuation becomes a microtask once the awaited value is ready | translation | |

### timers
| Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|
| ещё N мс / истёк | N ms left / expired | translation | chip info |
| X: таймер зарегистрирован в libuv на N мс (Node превращает D/пустую задержку в N мс). Колбэк выполнится в фазе timers, не раньше чем через N мс | X: the timer is registered in libuv for N ms (Node turns D / an empty delay into N ms). The callback runs in the timers phase, no sooner than N ms from now | translation | |
| X: браузер запускает таймер в Web APIs на N мс (вложенность > 5 → минимум 4 мс). Это минимальная задержка: потом колбэк лишь встанет в очередь задач | X: the browser starts a timer in Web APIs for N ms (nesting level > 5 → at least 4 ms). This is a minimum delay: when it expires, the callback only joins the task queue | factual fix | Note shown only when `clampedByNesting` is true (AUDIT: shown for negative/fractional delays) |
| Таймер N мс истёк → колбэк ждёт в очереди фазы timers | The N ms timer expired → its callback waits in the timers phase queue | translation | |
| Таймер N мс истёк → Web APIs кладут колбэк в очередь задач (macrotask) | The N ms timer expired → Web APIs put its callback in the task queue (macrotasks) | translation | |

### network
| Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|
| сеть: ещё N мс / соединение… N мс | network: N ms left / connecting… N ms | translation | chip info |
| fetch: запрос уходит в сеть (…), ~30 мс. Сразу возвращается промис в состоянии pending | fetch: the request goes to the network (…), about N ms. It returns a pending promise right away | translation | Duration is a parameter |
| ответ fetch URL | fetch response URL | translation | chip label |
| Ответ сети получен → задача «разрешить промис fetch» в очередь poll/очередь задач | The network response arrived → a "resolve the fetch promise" task goes to the poll queue/task queue | translation | |
| Соединение отклонено (ECONNREFUSED) → колбэк ошибки откладывается в фазу pending callbacks | Connection refused (ECONNREFUSED) → on some systems the OS reports this error late, so its callback is deferred to the pending callbacks phase | factual fix | "on some systems" |
| Сокет закрывается → обработчики 'close' попадут в фазу close callbacks | The socket closes → its 'close' handlers go to the close callbacks phase | translation | |
| net.connect: ОС начинает TCP-соединение (неблокирующий сокет, без пула потоков) | net.connect: the OS starts a TCP connection (a non-blocking socket, no thread pool) | translation | |

### threadPool
| Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|
| N мс (worker info) | N ms | translation | |
| X колбэк: fn | X callback: fn | translation | chip label |
| <содержимое PATH> | <contents of PATH> | translation | fake readFile data |
| X: работа уходит в пул потоков libuv (поток k из N), ~D мс. JS-поток не ждёт | X: the work goes to the libuv thread pool (thread k of N), about D ms. The JS thread doesn't wait | translation | |
| X: все N потока заняты → задача ждёт свободный поток (UV_THREADPOOL_SIZE) | X: all N threads are busy → the job waits for a free thread (UV_THREADPOOL_SIZE) | translation | Plural fixed |
| Поток пула закончил «X» → колбэк в очередь фазы poll; освободившийся поток берёт «Y» | A thread pool thread finished "X" → its callback goes to the poll phase queue; the freed thread picks up "Y" | translation | |

### browserLoop
| Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|
| Стек пуст, микрозадач нет → Event Loop берёт ОДНУ задачу из очереди задач: «X» | The call stack is empty and there are no microtasks → the event loop takes ONE task from the task queue: "X" | translation | |
| Очереди пусты, стек пуст. Event Loop простаивает до t=N мс | The queues and the call stack are empty. The event loop idles until t = N ms | translation | |
| Готово: стек пуст, Web APIs и все очереди пусты | Done: the call stack, Web APIs and every queue are empty | translation | |

### render
| Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|
| requestAnimationFrame → колбэк выполнится перед следующей отрисовкой кадра (~каждые 16 мс, ближайший кадр t=N мс) | requestAnimationFrame → the callback runs before the next frame is painted (about every 16 ms at 60 Hz; next frame at t = N ms) | factual fix | 60 Hz assumption stated |
| Пора рисовать кадр (t=N мс). Перед отрисовкой выполняются ВСЕ колбэки requestAnimationFrame, накопленные к этому моменту | Time to paint a frame (t = N ms). Before painting, ALL requestAnimationFrame callbacks queued so far run | translation | |
| rAF-колбэк «X» → на стек | rAF callback "X" → onto the call stack | translation | |
| Style → Layout → Paint: браузер перерисовывает страницу. Пока стек занят, этот шаг невозможен — поэтому долгий JS «замораживает» интерфейс | Style → Layout → Paint: the browser redraws the page. This step can't happen while the call stack is busy, which is why long-running JS freezes the UI | translation | |

### blocking
| Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|
| Тяжёлая синхронная работа на N мс. Стек занят → event loop заблокирован, ни один колбэк не может выполниться | Heavy synchronous work for N ms. The call stack is busy → the event loop is blocked, and no callback can run | translation | |
| Прошло N мс, работа закончена. Всё, что «созрело» за это время, ждёт в очередях | N ms passed and the work is done. Everything that became ready meanwhile waits in the queues | translation | |

### nodeLoop and PHASE_INFO
| Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|
| setImmediate внутри фазы check → колбэк попадёт в check СЛЕДУЮЩЕЙ итерации (поэтому рекурсия через setImmediate не блокирует цикл) | setImmediate inside the check phase → the callback goes to the check phase of the NEXT iteration (that is why recursive setImmediate does not block the event loop) | translation | |
| setImmediate → колбэк в очередь фазы check (выполнится сразу после фазы poll) | setImmediate → the callback goes to the check phase queue (it runs right after the poll phase) | translation | |
| Итерация N, фаза X: INFO. В очереди: K / Очередь пуста → переходим дальше | Iteration N, X phase: INFO. Queued: K / The queue is empty → moving on | translation | Doc phase names via `PHASE_NAMES` |
| Фаза X: «Y» → на стек | X phase: "Y" → onto the call stack | translation | |
| poll: колбэков нет и setImmediate не ждут → loop блокируется в poll и ждёт завершения I/O (до t=N мс) | poll: no callbacks and no pending setImmediate → the event loop blocks in poll and waits for I/O to finish (until t = N ms) | translation | |
| poll: делать нечего → ждём здесь до ближайшего таймера (t=N мс), потом идём по кругу в timers | poll: nothing to do → the event loop waits here until the nearest timer (t = N ms), then wraps around to timers | translation | |
| Нет активных таймеров, I/O и колбэков → event loop останавливается, процесс Node.js завершается | No active timers, I/O or callbacks left → the event loop stops and the Node.js process exits | translation | |
| timers: колбэки setTimeout/setInterval, чьё время истекло | callbacks of setTimeout/setInterval whose time is up | translation | |
| pending: отложенные системные колбэки (например, ошибки TCP вроде ECONNREFUSED) | deferred system callbacks (for example, TCP errors such as ECONNREFUSED on some systems) | factual fix | "on some systems" |
| poll: колбэки ввода-вывода (fs, сеть). Если делать нечего — loop ждёт здесь | I/O callbacks (fs, network). When there is nothing else to do, the event loop waits here | translation | |
| check: колбэки setImmediate | setImmediate callbacks | translation | |
| close: обработчики событий 'close' (socket.on('close')) | 'close' event handlers (socket.on('close')) | translation | |

### stop
| Original (RU) | New (EN) | Change type | Note |
|---|---|---|---|
| Остановлено после 900 шагов: код не даёт циклу событий двигаться дальше (бесконечные микрозадачи/nextTick = «голодание» event loop). Реальная вкладка/процесс здесь бы зависли | Stopped after 900 steps: the simulator's step limit was reached. If the queues never empty (endless microtasks or nextTick calls), the event loop is starved, and a real tab or process would hang here | factual fix | No longer blames starvation for every long run |

## Gaps & questions
1. **Footnote vs new engine.** The footnote keeps today's numbers (readFile 3 ms, pbkdf2 40 ms, fetch 30 ms, ~1 ms per Node iteration, 900 steps). PLAN changes readFile to ≈ 0.5 ms and adds a ≈ 0.5 ms loop bootstrap; the engine port should pass its real values to `footnote.timing()` (`SIM_DEFAULTS`).
2. **`while(true)` warning.** "It can't be stopped" stays true until the Web Worker timeout lands. Once it does, replace `footnote.infiniteLoop` with something like "An endless loop is stopped after 2 seconds." (needs the final timeout value), and add a matching step/error message.
3. **Book example 1-5 `realNodeCheck`.** It stays `false` (no `real` flag in the source), and today's simulator still prints the book order. After the Node 26 timing change the engine port can flip it to `true`; real Node v26.11.1 prints 8, 3, 2, 4, 7, 1, 6, 5 (verified).
4. **`expected` coverage.** Set for the 8 real-checked examples, for example 1-5 (Node 26 answer) and for the two starvation examples (`[]`, since their comments state nothing prints). Left out where output is simulator-specific or not guaranteed: rAF order, fetch timing, nested-timer timestamps, thread-pool timestamps, setTimeout vs setImmediate in main, the setImmediate tick counts, and pending/close (whose close/error order is an open engine bug).
5. **pending-and-close.** The engine bug (close printed before error) affects this example's output, not its copy. No expected output until the engine is fixed.
6. **Engine-side switches the copy now depends on:** `microtasks.nextTickQueued(insidePromise)`, `timers.registeredBrowser(..., clampedByNesting)` and the correct `nodeOnlyApi` / `browserOnlyApi` choice.
7. **ES modules caveat** is stated only in the Node cheat sheet. The simulator runs CommonJS (`require`), so no step message mentions it.
8. **Legend color token `nexttick`** is new (pink meant both render and nextTick). The design phase must define it.
9. **Rule bodies dropped bold/italic emphasis** (only inline `code` is supported). If the renderer can do bold, "one task" / "all microtasks" / "next iteration" were bold in the original.
10. **Phase numbers ①–⑥** are not in the copy; the phase ring design decides whether to show them.
