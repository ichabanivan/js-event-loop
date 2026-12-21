// The /theory/ page: chapters of prose (`backticks` mark inline code), code samples, diagrams and practice links.

/** Diagrams drawn in code; see src/components/theory/. */
export type DiagramId =
  | 'runtime'
  | 'queue-vs-stack'
  | 'call-stack'
  | 'now-later'
  | 'browser-loop'
  | 'frame-budget'
  | 'chunking'
  | 'node-loop'
  | 'workers';

export interface CodeSample {
  readonly code: string;
  /** What it prints, in order. */
  readonly output?: string;
}

/** A link to an example in a visualizer; its title comes from the example. */
export interface Practice {
  readonly mode: 'browser' | 'node';
  readonly slug: string;
}

export interface Chapter {
  readonly id: string;
  readonly title: string;
  readonly paragraphs: readonly string[];
  readonly diagram?: DiagramId;
  readonly code?: CodeSample;
  /** Paragraphs after the diagram or code. */
  readonly after?: readonly string[];
  /** Short rules, shown as a list. */
  readonly points?: readonly string[];
  readonly practice?: readonly Practice[];
}

export const theoryPage = {
  heading: 'How the event loop works',
  lead: 'The theory behind the visualizers, from the call stack to Node.js phases. Each chapter ends with examples to step through.',
  toc: 'Chapters',
  practice: 'Step through it',
  output: 'Output',
  diagramLabel: 'Diagram',
} as const;

export const chapters: readonly Chapter[] = [
  {
    id: 'one-thread',
    title: 'One thread, one thing at a time',
    paragraphs: [
      'At its core, JavaScript is synchronous, blocking and single-threaded: the engine runs one operation at a time, and the next one waits until the current one is done.',
      'A process is a whole running program. A thread is one line of work inside it, and a process can have several. Think of a car trip from A to B as the process, and each action on the way (starting the engine, changing gear, turning) as work done on a thread. JavaScript code gets one such thread, so it can never do two things at the same moment.',
      'Yet a page reacts to clicks while it waits for the network, and a Node.js server serves thousands of connections. The trick is that the slow work does not happen in JavaScript. The browser or Node.js does it elsewhere and hands JavaScript a callback when the result is ready. The event loop decides when each callback gets its turn.',
    ],
  },
  {
    id: 'building-blocks',
    title: 'The building blocks: stack, heap, queues and APIs',
    paragraphs: [
      'Four parts work together. The call stack is where code runs. The heap is where objects live. Queues hold callbacks that are ready to run. Web APIs (in the browser) or libuv (in Node.js) do the slow work outside the JavaScript thread.',
    ],
    diagram: 'runtime',
    after: [
      'A queue is first in, first out (FIFO): adding an item is called enqueue, taking one out is called dequeue, and the oldest item always leaves first. A stack is last in, first out (LIFO): the last item pushed is the first one popped. The heap has no order at all: it is simply the least structured part of memory, where objects are stored and freed as needed, so it is never used to order work.',
      'Web APIs such as timers, `fetch` and the Geolocation API are not part of the JavaScript language. The browser implements them in native code and exposes them to JavaScript as functions. That is why a timer keeps counting while your code runs: the counting happens outside the JavaScript thread.',
    ],
    points: [
      'Call stack: where functions run, one frame per call (LIFO).',
      'Heap: unordered memory for objects.',
      'Queue: callbacks waiting for their turn (FIFO).',
      'Web APIs or libuv: slow work done outside the JavaScript thread.',
    ],
  },
  {
    id: 'queue-and-stack',
    title: 'Queue versus stack',
    paragraphs: [
      'The event loop moves work from queues to the stack, so the two orders matter. A queue serves callbacks in arrival order. A stack serves calls in reverse order: the function called last finishes first.',
    ],
    diagram: 'queue-vs-stack',
  },
  {
    id: 'call-stack',
    title: 'The call stack and stack overflow',
    paragraphs: [
      'Every function call creates an execution context and pushes it onto the call stack as a frame. When a function calls another one, the new frame goes on top and the caller waits below it. When a function returns, its frame is popped and the caller continues.',
      'A task can have one step or many. One `console.log` is a single step. A function with three `console.log` calls is a three-step task, and it runs to the end before anything else can start.',
    ],
    code: {
      code: `function multiply(a, b) {
  return a * b;
}
function square(n) {
  return multiply(n, n);
}
console.log(square(3));`,
      output: '9',
    },
    diagram: 'call-stack',
    after: [
      'The stack is not infinite. A function that calls itself with no condition to stop keeps pushing frames until the engine runs out of room and throws `RangeError: Maximum call stack size exceeded`. This is a stack overflow.',
    ],
    practice: [
      { mode: 'browser', slug: 'call-stack-and-settimeout' },
      { mode: 'browser', slug: 'deep-call-stack' },
    ],
  },
  {
    id: 'sync-and-async',
    title: 'Now and later: synchronous and asynchronous',
    paragraphs: [
      'Most asynchronous APIs have a synchronous half and an asynchronous half. The call itself runs now. The callback runs later, after the current code has finished.',
    ],
    points: [
      '`setTimeout(fn, ms)` registers the timer now; `fn` runs later as a task.',
      'The function passed to `new Promise(…)` runs now. `Promise.resolve()` and `Promise.reject()` return a settled promise now.',
      'Handlers passed to `then`, `catch` and `finally` always run later, as microtasks, even when the promise is already settled.',
      '`fetch(url)` sends the request now and returns a pending promise. Its `then` handlers run later, after the response arrives.',
    ],
    code: {
      code: `const promise = Promise.resolve();
promise.then(() => console.log('handler'));
console.log('code after then');`,
      output: 'code after then\nhandler',
    },
    diagram: 'now-later',
    after: [
      'The promise was fulfilled from the start, yet the handler runs second. When a promise settles, or a handler is attached to one that has already settled, the handler is put in a queue. The engine takes it from the queue only once the current code has finished. Every promise handler goes through this queue.',
    ],
    practice: [
      { mode: 'browser', slug: 'quiz-promise-and-timer' },
      { mode: 'browser', slug: 'promise-reject-catch' },
    ],
  },
  {
    id: 'tasks-and-microtasks',
    title: 'Tasks and microtasks',
    paragraphs: [
      'There are two kinds of queued work. Tasks (also called macrotasks) are independent jobs: running a script, handling an event, a `setTimeout` or `setInterval` callback, a network callback, a `postMessage`. They wait in the task queue.',
      'Microtasks are small follow-ups to the code that just ran: promise handlers (`then`, `catch`, `finally`), the rest of an async function after `await`, callbacks passed to `queueMicrotask`, and `MutationObserver` callbacks. They wait in the microtask queue, which the ECMAScript spec calls PromiseJobs.',
    ],
    points: [
      'Right after every task, the engine runs every microtask before it takes the next task, renders, or handles any event.',
      'Microtasks queued by microtasks run in the same pass, so the microtask queue is always empty before the next task.',
      'Between two microtasks nothing else happens: no rendering, no events, no new network data.',
    ],
    code: {
      code: `setTimeout(() => console.log('timeout'));
Promise.resolve().then(() => console.log('promise'));
console.log('code');`,
      output: 'code\npromise\ntimeout',
    },
    practice: [
      { mode: 'browser', slug: 'sync-micro-macro' },
      { mode: 'browser', slug: 'quiz-timer-from-microtask' },
    ],
  },
  {
    id: 'browser-loop',
    title: 'The browser event loop',
    paragraphs: [
      'The idea is simple: an endless loop in which the engine waits for work, does it, and waits again. While it waits, it uses almost no CPU. A simplified version of the browser’s loop looks like this:',
    ],
    code: {
      code: `while (true) {
  const task = taskQueue.takeOldest(); // the script, a click, a timer…
  run(task);

  while (microtaskQueue.length > 0) {
    run(microtaskQueue.takeOldest()); // then, await, queueMicrotask
  }

  if (isFrameDue()) {
    runAnimationFrameCallbacks(); // requestAnimationFrame
    render(); // style → layout → paint
  }

  waitUntil(() => taskQueue.length > 0);
}`,
    },
    diagram: 'browser-loop',
    after: [
      'Rendering never happens in the middle of a task, however long the task runs. DOM changes appear on the screen only after the task and its microtasks are done. A task that runs for too long freezes the page: clicks wait, nothing repaints, and eventually the browser offers to stop the script.',
      'The real algorithm in the HTML spec has more detail (several task queues with priorities, idle callbacks), but this order is the part that decides what you see.',
    ],
    practice: [
      { mode: 'browser', slug: 'all-together' },
      { mode: 'browser', slug: 'raf-and-rendering' },
    ],
  },
  {
    id: 'frames',
    title: 'Frames and the 16 ms budget',
    paragraphs: [
      'A 60 Hz screen shows a new frame about every 16.7 ms (1000 ms ÷ 60). In each frame the browser has to run your callbacks, the animation frame callbacks, and then compute styles, lay out the page and paint it.',
    ],
    diagram: 'frame-budget',
    after: [
      'So an event handler should finish well under 16.7 ms. The browser needs part of the frame for its own work, and a handler that runs longer makes the page miss frames and stutter.',
    ],
    practice: [{ mode: 'browser', slug: 'book-1-2-blocking' }],
  },
  {
    id: 'splitting-work',
    title: 'Splitting heavy work',
    paragraphs: [
      'A heavy computation, such as highlighting a large file or counting to a billion, blocks everything while it runs. The fix is to split it into chunks and schedule each chunk as its own task with `setTimeout`. Between chunks the event loop can handle clicks and repaint, and the total time stays about the same.',
    ],
    code: {
      code: `let i = 0;

function count() {
  // Schedule the next chunk first: nested timers wait at least 4 ms.
  if (i < 1e9 - 1e6) setTimeout(count);

  do {
    i++;
  } while (i % 1e6 !== 0); // one chunk: a million steps
}

count();`,
    },
    diagram: 'chunking',
    after: [
      'Why schedule the next chunk at the start? After five levels of nested timers, browsers wait at least 4 ms before running a timer, even when the delay is 0. Scheduling early lets that wait overlap with the chunk’s work.',
      'Chunks also make progress visible. If each chunk writes the current count into the page, the browser paints the new value between chunks. Do the same with `queueMicrotask` instead of `setTimeout` and you see only the final value: microtasks run back to back, with no rendering in between.',
      'The same trick defers work until an event has finished. Inside a click handler, `setTimeout(() => …)` runs after the event has bubbled through every handler, which is useful for dispatching your own events.',
    ],
    practice: [
      { mode: 'browser', slug: 'chunks-with-tasks' },
      { mode: 'browser', slug: 'chunks-with-microtasks' },
      { mode: 'browser', slug: 'nested-settimeout-clamp' },
    ],
  },
  {
    id: 'microtask-queue',
    title: 'The microtask queue in depth',
    paragraphs: [
      'The microtask queue is FIFO, and a microtask runs only when no other code is running. In a chain of `then` calls, each handler is a separate microtask: it is queued when the previous one finishes, and it waits behind any microtasks queued before it.',
      'So if some code must run after a handler, do not write it below the chain: put it in the next `then`. Code written after the chain runs first, because it is part of the current task.',
    ],
    code: {
      code: `Promise.resolve()
  .then(() => console.log('handler'))
  .then(() => console.log('runs after the handler'));`,
      output: 'handler\nruns after the handler',
    },
    after: [
      'An unhandled rejection is one that still has no handler when the microtask queue runs empty. At that point the browser fires the `unhandledrejection` event (and Node.js, by default, crashes the process). A `catch` attached later, for example inside a `setTimeout`, comes too late for that check, although it still receives the error.',
    ],
    practice: [
      { mode: 'browser', slug: 'promise-chains' },
      { mode: 'browser', slug: 'promise-errors' },
      { mode: 'browser', slug: 'quiz-two-async-functions' },
    ],
  },
  {
    id: 'node-loop',
    title: 'The Node.js event loop',
    paragraphs: [
      'Node.js uses the same idea with a different shape. Its loop, provided by libuv, goes through phases, and each phase has its own queue: timers, pending callbacks, idle and prepare, poll, check, and close callbacks. Node.js also has two microtask-like queues: `process.nextTick` callbacks and promise callbacks.',
    ],
    code: {
      code: `runMainModule();
drain(nextTickQueue); drain(promiseQueue);

while (loopIsAlive()) {
  for (const phase of [timers, pending, idlePrepare, poll, check, close]) {
    for (const callback of phase.readyCallbacks()) {
      run(callback);
      drain(nextTickQueue); // all nextTick callbacks first
      drain(promiseQueue); // then all promise callbacks
    }
  }
}`,
    },
    diagram: 'node-loop',
    points: [
      'Main code runs first, then all nextTick callbacks, then all promise callbacks, and only then the loop.',
      'After every single callback, Node.js drains nextTick first and then promises.',
      '`setImmediate` runs in the check phase. Called from an I/O callback, it always runs before any timer.',
      'File system, crypto, `dns.lookup` and zlib work runs in the libuv thread pool (4 threads by default) and comes back in the poll phase.',
      'When no timers, I/O or handles are left, the loop ends and the process exits.',
    ],
    practice: [
      { mode: 'node', slug: 'nexttick-vs-promise' },
      { mode: 'node', slug: 'book-1-5' },
      { mode: 'node', slug: 'all-together' },
      { mode: 'node', slug: 'quiz-interval-and-chain' },
    ],
  },
  {
    id: 'workers',
    title: 'Web Workers: a second event loop',
    paragraphs: [
      'For long computations that must not block the page, use a Web Worker. A worker runs in its own thread, with its own call stack, heap and event loop. A cross-origin iframe also gets its own.',
      'Two event loops never share variables. They talk only by sending messages: `postMessage` adds a message to the other side’s task queue. Workers have no access to the DOM, so they are for computation. Several workers can use several CPU cores at once.',
    ],
    diagram: 'workers',
  },
  {
    id: 'summary',
    title: 'Summary',
    paragraphs: ['The rules that decide almost every ordering question:'],
    points: [
      'Synchronous code runs to the end. Nothing interrupts it: not a 0 ms timer, not a click, not a finished request.',
      'Asynchronous calls run their synchronous half now and queue their callback for later.',
      'After each task, all microtasks run, including the ones they add.',
      'The browser takes one task per loop turn and renders between tasks, when a frame is due.',
      'To give the browser room, split work with `setTimeout`. To run code right after the current code but before rendering, use `queueMicrotask`.',
      'Node.js runs its loop in phases and drains nextTick, then promises, after every callback.',
    ],
    practice: [
      { mode: 'browser', slug: 'quiz-promise-and-timer' },
      { mode: 'node', slug: 'quiz-interval-and-chain' },
    ],
  },
];

/** Labels inside the diagrams (each diagram also has a caption). */
export const diagrams = {
  runtime: {
    caption: 'The JavaScript runtime: the engine (heap and call stack), the APIs around it, and the queues the event loop reads.',
    engine: 'JavaScript engine',
    heap: { title: 'Heap', items: ['{ user }', '[ items ]', 'function () {…}'] },
    stack: { title: 'Call stack', items: ['handleClick()', 'script'] },
    apis: { title: 'Web APIs / libuv', items: ['timers', 'fetch, network', 'DOM events', 'file system'] },
    toQueue: 'callback ready',
    toStack: 'event loop: moves a callback onto the stack when it is empty',
    micro: { title: 'Microtask queue', items: ['then', 'await', 'queueMicrotask'] },
    tasks: { title: 'Task queue', items: ['setTimeout', 'click', 'network'] },
  },
  queueVsStack: {
    caption: 'A queue serves the oldest item first; a stack serves the newest item first.',
    queue: { title: 'Queue: first in, first out', in: 'enqueue', out: 'dequeue', items: ['C', 'B', 'A'], note: 'A arrived first, so A leaves first.' },
    stack: { title: 'Stack: last in, first out', in: 'push', out: 'pop', items: ['C', 'B', 'A'], note: 'C arrived last, so C leaves first.' },
  },
  callStack: {
    caption: 'The call stack while `console.log(square(3))` runs. Time goes left to right; the top frame is the one running.',
    steps: [
      { label: '1', frames: ['script'] },
      { label: '2', frames: ['script', 'square(3)'] },
      { label: '3', frames: ['script', 'square(3)', 'multiply(3, 3)'] },
      { label: '4', frames: ['script', 'square(3)'], note: 'returns 9' },
      { label: '5', frames: ['script', 'console.log(9)'] },
      { label: '6', frames: [], note: 'empty' },
    ],
    overflow: { title: 'Stack overflow', frames: ['f()', 'f()', 'f()', 'f()', '…'], error: 'RangeError: Maximum call stack size exceeded' },
  },
  nowLater: {
    caption: 'A promise handler always waits until the current code is done.',
    now: 'Now: the current task',
    nowSteps: ['`promise.then(handler)`: the handler goes to the microtask queue', '`console.log(\'code after then\')` prints'],
    boundary: 'the current code finishes',
    later: 'Later: a microtask',
    laterSteps: ['the handler is taken from the queue and runs'],
    waiting: 'handler waits in the microtask queue',
  },
  browserLoop: {
    caption: 'Each turn of the browser event loop: one task, then every microtask, then rendering if a frame is due.',
    columns: ['Task: one', 'Microtasks: all of them', 'Render: if a frame is due'],
    turns: [
      { task: 'script', micro: 'then, await', render: 'rAF → style → layout → paint' },
      { task: 'click handler', micro: 'queueMicrotask', render: 'not due yet' },
      { task: 'setTimeout callback', micro: 'none', render: 'rAF → style → layout → paint' },
    ],
    turn: (n: number) => `Turn ${n}`,
    repeat: 'Then the loop waits for the next task and starts again.',
  },
  frameBudget: {
    caption: 'One frame at 60 Hz lasts about 16.7 ms, and the browser needs part of it.',
    frame: 'one frame ≈ 16.7 ms',
    parts: [
      { label: 'your task + microtasks', tone: 'sync', weight: 6 },
      { label: 'rAF', tone: 'render', weight: 2 },
      { label: 'style', tone: 'phase', weight: 2 },
      { label: 'layout', tone: 'phase', weight: 2 },
      { label: 'paint', tone: 'io', weight: 2 },
      { label: 'idle', tone: 'line-strong', weight: 2 },
    ],
    long: 'a 40 ms task',
    missed: 'two frames missed: the page freezes',
  },
  chunking: {
    caption: 'The same work as one long task, as chunks in tasks, and as chunks in microtasks.',
    rows: [
      { title: 'One long task', note: 'clicks and painting wait until the very end', parts: ['work', 'work', 'work', 'work', 'render'] },
      { title: 'Chunks with setTimeout', note: 'the page can paint and react between chunks', parts: ['chunk', 'render', 'click', 'chunk', 'render', 'chunk', 'render'] },
      { title: 'Chunks with queueMicrotask', note: 'microtasks run back to back: one render at the end', parts: ['chunk', 'chunk', 'chunk', 'chunk', 'render'] },
    ],
  },
  nodeLoop: {
    caption: 'Node.js: main code first, then the loop phases. After every callback, nextTick callbacks and then promise callbacks run.',
    start: ['main module', 'nextTick queue', 'promise queue'],
    phases: ['timers', 'pending callbacks', 'idle, prepare', 'poll', 'check', 'close callbacks'],
    phaseNotes: ['setTimeout, setInterval', 'deferred system errors', 'internal', 'I/O callbacks, waits here', 'setImmediate', "socket.on('close')"],
    afterEach: 'after every callback: nextTick queue → promise queue',
    repeat: 'next iteration',
    exit: 'nothing left → the process exits',
  },
  workers: {
    caption: 'A worker has its own thread, stack, heap and event loop. The two sides talk only through messages.',
    main: { title: 'Main thread', items: ['call stack', 'heap', 'event loop', 'DOM'] },
    worker: { title: 'Worker thread', items: ['call stack', 'heap', 'event loop', 'no DOM'] },
    toWorker: 'postMessage(data)',
    toMain: 'message event',
  },
} as const;
