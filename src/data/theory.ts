// The /theory/ page: how asynchronous JavaScript works, from one thread to Node.js phases.
// Prose may contain `backticks` (inline code). src/data/<locale>/theory.ts mirrors this file.
import type { Widen } from '../lib/locales.ts';

/** Diagrams drawn as SVG in src/components/theory/diagrams/. */
export type DiagramId =
  | 'process-thread'
  | 'runtime'
  | 'queue'
  | 'stack'
  | 'heap'
  | 'call-stack'
  | 'stack-trace'
  | 'stack-overflow'
  | 'sync-async'
  | 'promise-states'
  | 'promise-chain'
  | 'combinators'
  | 'await'
  | 'timers'
  | 'browser-loop'
  | 'frame-budget'
  | 'chunking'
  | 'node-loop'
  | 'workers';

/** One piece of a chapter, rendered in order. A plain string is a paragraph. */
export type Block =
  | string
  | { readonly diagram: DiagramId }
  /** `title` names it (e.g. "Pseudocode"); `output` is what it prints, one line per log. */
  | { readonly code: string; readonly title?: string; readonly output?: string }
  | { readonly points: readonly string[] }
  /** A highlighted pitfall or rule of thumb. */
  | { readonly note: string }
  /** A question to answer before revealing `answer`; `code` is the snippet it asks about. */
  | { readonly quiz: string; readonly code?: string; readonly answer: string };

/** A link to an example in a visualizer; its title comes from the example itself. */
export type Practice = { readonly mode: 'browser' | 'node'; readonly slug: string };

export type Chapter = {
  readonly id: string;
  readonly title: string;
  readonly blocks: readonly Block[];
  readonly practice?: readonly Practice[];
};

export const theoryPage = {
  heading: 'How asynchronous JavaScript works',
  lead: 'One thread, a call stack, a heap and a few queues: everything that decides when your code runs, drawn step by step. Each chapter links to examples you can step through.',
  toc: 'Contents',
  practice: 'Step through it',
  output: 'Output',
  code: 'Code',
  pseudocode: 'Pseudocode',
  note: 'Remember',
  pause: 'Pause',
  play: 'Play',
  prev: 'Previous step',
  next: 'Next step',
  timeline: 'Animation time',
  quiz: 'Check yourself',
  answer: 'Show answer',
  part: (n: number) => `Part ${n}`,
} as const;

const P = 'Pseudocode';

export const parts = [
  {
    title: 'Foundations: one thread, a stack and a heap',
    chapters: [
      {
        id: 'one-thread',
        title: 'One thread, one thing at a time',
        blocks: [
          'At its core, JavaScript is synchronous, blocking and single-threaded. The engine does one operation at a time. The next operation waits until the current one is done.',
          'A process is a whole running program. A thread is one line of work inside a process. One process can have several threads. Picture a car trip from A to B as the process. Starting the engine, steering and checking the map are steps along the way. With one driver, the steps happen one after another, never at the same moment. A second driver would be a second thread.',
          { diagram: 'process-thread' },
          'Your JavaScript code gets one such thread, called the main thread. Yet a page still reacts to clicks while it waits for the network. A Node.js server still serves thousands of connections. How?',
          'The trick is that the slow work does not happen in JavaScript. The browser or Node.js does it elsewhere: on other threads or in the operating system. When the result is ready, your callback gets a turn. A callback is a function you hand over now so that someone can call it later. The event loop decides when each callback runs.',
          {
            note: 'Single-threaded means your code never runs two lines at the same time. It does not mean that the browser or Node.js has only one thread.',
          },
        ],
      },
      {
        id: 'runtime',
        title: 'The runtime: engine, APIs and queues',
        blocks: [
          'The runtime is everything around your code that makes it run. It has a few parts that work together. The call stack is where code runs. The heap is where objects live. Web APIs (in the browser) or libuv (a C library inside Node.js) do the slow work outside the JavaScript thread. Queues hold callbacks that are ready to run. When the stack is empty, the event loop moves the next callback onto it.',
          { diagram: 'runtime' },
          'Web APIs are not part of the JavaScript language. Timers, `fetch`, DOM events and the Geolocation API are examples. The browser writes them in native code (often C++) and gives them to JavaScript as functions. That is why a timer keeps counting while your code runs: the counting happens outside the JavaScript thread.',
          {
            points: [
              'Call stack: where functions run, one entry (a frame) per call.',
              'Heap: memory for objects, with no order.',
              'Queues: callbacks waiting for their turn.',
              'Web APIs or libuv: slow work done outside the JavaScript thread.',
              'Event loop: when the stack is empty, it takes the next callback from a queue.',
            ],
          },
        ],
        practice: [{ mode: 'browser', slug: 'call-stack-and-settimeout' }],
      },
      {
        id: 'queue',
        title: 'Queue: first in, first out',
        blocks: [
          'A queue works like a line at a ticket office. New items join at the back (enqueue). Items leave from the front (dequeue). The oldest item always leaves first. This rule is called first in, first out, or FIFO.',
          { diagram: 'queue' },
          'The event loop uses queues so that callbacks run in the order they became ready. Two timers with the same delay run in the order you set them. Two promise handlers run in the order they were queued. A handler is queued once its promise has a result, or right away if it already has one.',
        ],
        practice: [{ mode: 'browser', slug: 'timers-different-delays' }],
      },
      {
        id: 'stack',
        title: 'Stack: last in, first out',
        blocks: [
          'A stack works like a pile of boxes. You can only put a box on top (push) or take the top box off (pop). The bottom stays where it is. The last box in is the first one out. This rule is called last in, first out, or LIFO. On the call stack, each box is called a frame.',
          { diagram: 'stack' },
          'The call stack is a stack of function calls. The function on top is the one running right now. Every function below it is waiting for the function above it to return.',
        ],
      },
      {
        id: 'heap',
        title: 'Heap: memory without order',
        blocks: [
          'The heap is a large area of memory where objects, arrays and functions live. Unlike a queue or a stack, it has no order. So it never decides what runs next. A stack frame does not hold an object itself. It holds a reference: an address that points to the object in the heap.',
          { diagram: 'heap' },
          'When nothing references an object any more, the engine’s garbage collector frees its memory. A callback keeps alive everything it references until it has run. For example, a timer callback holds on to the variables it uses from the code around it. It lets them go when the timer fires or when you cancel it with `clearTimeout`.',
          {
            note: 'Primitive values, such as numbers, can be stored right in the frame. Objects live in the heap and are shared by reference. Engines may optimize this, but the model explains how JavaScript behaves.',
          },
        ],
      },
      {
        id: 'call-stack',
        title: 'The call stack, step by step',
        blocks: [
          'Every function call creates an execution context: its arguments, its local variables and `this`. The engine pushes this context onto the call stack as a frame. When a function calls another one, the new frame goes on top. The caller waits below it. When a function returns, its frame is popped off. Then the caller continues where it stopped.',
          {
            code: `function multiply(a, b) {
  return a * b;
}
function square(n) {
  return multiply(n, n);
}
function printSquare(n) {
  const squared = square(n);
  console.log(squared);
}
printSquare(4);`,
            output: '16',
          },
          { diagram: 'call-stack' },
          'A task is one piece of work that the engine runs from start to finish, such as the whole script above. It can have one step or many. One `console.log` is a single step. A function with three `console.log` calls is a three-step task. Either way, it runs to the end before anything else can start.',
          'You also see the stack in error messages. Sometimes code throws an error and nothing catches it. Then the console prints the stack at that moment. The function that threw is on top. Below it is every function that was waiting for it, down to the global code.',
          { diagram: 'stack-trace' },
          {
            quiz: 'While `multiply` runs, which frames are on the call stack, from top to bottom?',
            answer:
              '`multiply`, `square`, `printSquare` and, at the bottom, the global script. Each caller waits below the function it called.',
          },
        ],
        practice: [{ mode: 'browser', slug: 'deep-call-stack' }],
      },
      {
        id: 'stack-overflow',
        title: 'Stack overflow',
        blocks: [
          'The stack has a size limit. Some functions call themselves; this is called recursion. If such a function has no condition to stop, it keeps pushing frames until the engine runs out of room. Then the engine throws `RangeError: Maximum call stack size exceeded`. This is a stack overflow.',
          {
            code: `function countDown(n) {
  return countDown(n - 1); // no stop condition
}
countDown(3); // RangeError: Maximum call stack size exceeded`,
          },
          { diagram: 'stack-overflow' },
          'The fix is a base case. A base case is a condition under which the function returns without calling itself, such as `if (n === 0) return;`. Real engines allow thousands of frames (about ten thousand in Chrome; it depends on the engine and on frame size). So deep but finite recursion usually works. Endless recursion never does.',
          {
            note: 'A stack overflow is a synchronous error. You can catch it with `try…catch`. It never involves the event loop.',
          },
        ],
        practice: [{ mode: 'browser', slug: 'stack-overflow' }],
      },
    ],
  },
  {
    title: 'Asynchronous code: callbacks, promises, async/await',
    chapters: [
      {
        id: 'sync-async',
        title: 'Now and later',
        blocks: [
          'Synchronous code runs now, line by line. Asynchronous code finishes later. Most asynchronous APIs have two halves. The call itself runs now. The callback runs later, after the current code has finished. Two words come up before Part 3 explains them. A task is a callback the event loop runs as a separate job, such as a timer callback. A microtask is a small callback that runs right after the current code, before the next task.',
          { diagram: 'sync-async' },
          {
            points: [
              '`setTimeout(fn, ms)` registers the timer now. `fn` runs later, as a task.',
              'The function passed to `new Promise(…)` runs now. `Promise.resolve(value)` with a plain value and `Promise.reject(error)` return a promise that already has its result.',
              'Handlers passed to `then`, `catch` and `finally` always run later, as microtasks. This is true even when the promise already has its result.',
              '`fetch(url)` sends the request now and returns a pending promise. Its `then` handlers run later, after the response arrives.',
            ],
          },
          {
            code: `console.log('1: now');
setTimeout(() => console.log('3: later, a task'), 0);
Promise.resolve().then(() => console.log('2: later, a microtask'));`,
            output: '1: now\n2: later, a microtask\n3: later, a task',
          },
          {
            quiz: 'In what order are the letters printed?',
            code: `console.log('A');
setTimeout(() => console.log('B'), 0);
console.log('C');`,
            answer:
              'A, C, B. The timer callback waits in the task queue until the whole script has finished, even with a 0 ms delay.',
          },
        ],
        practice: [{ mode: 'browser', slug: 'sync-micro-macro' }],
      },
      {
        id: 'callbacks',
        title: 'Callbacks',
        blocks: [
          'The oldest way to get a result later is a callback. You pass a function, and the API calls it when the work is done. Node.js uses the error-first convention. The first argument is an error, or `null` if nothing went wrong. The other arguments are the results.',
          {
            code: `loadScript('/a.js', (error, script) => {
  if (error) return handle(error);
  loadScript('/b.js', (error, script) => {
    if (error) return handle(error);
    loadScript('/c.js', (error, script) => {
      // …every step nests one level deeper
    });
  });
});`,
          },
          'Each step that depends on the previous one nests one level deeper. This shape is called callback hell, or the pyramid of doom. It is hard to read, and every level has to handle its own errors. Promises solve both problems.',
        ],
      },
      {
        id: 'promises',
        title: 'Promises',
        blocks: [
          'A promise is an object that stands for a result that is not ready yet. Think of the receipt you get when you order food: the meal is not ready, but the receipt says it will come. A promise starts pending. Later it settles: it becomes either fulfilled with a value or rejected with an error. After that it never changes. (It may also stay pending forever.)',
          { diagram: 'promise-states' },
          {
            code: `const promise = new Promise((resolve, reject) => {
  // the executor runs right away, synchronously
  setTimeout(() => resolve('done'), 1000);
});

promise.then(
  (value) => console.log(value), // runs if fulfilled
  (error) => console.log(error), // runs if rejected
);`,
            output: 'done',
          },
          {
            points: [
              'The function passed to `new Promise` is the executor. If it throws, the promise is rejected with that error.',
              'Only the first call to `resolve` or `reject` counts. Later calls are ignored.',
              '`catch(f)` is a shorthand for `then(null, f)`. `finally(f)` runs in both cases. It gets no value and passes the result on unchanged, unless `f` throws or returns a rejected promise.',
              'You can attach a handler to a promise that is already settled. The handler still runs, but always later, as a microtask.',
            ],
          },
          {
            quiz: 'In what order are the numbers printed?',
            code: `const p = new Promise((resolve) => {
  console.log('1');
  resolve();
});
p.then(() => console.log('3'));
console.log('2');`,
            answer:
              '1, 2, 3. The executor runs right away, synchronously. Only the `.then` handler waits, in the microtask queue.',
          },
        ],
        practice: [
          { mode: 'browser', slug: 'settimeout-as-promise' },
          { mode: 'browser', slug: 'quiz-promise-and-timer' },
        ],
      },
      {
        id: 'chaining',
        title: 'Chaining and errors',
        blocks: [
          'Every call to `then` returns a new promise, so you can chain calls one after another. What a handler returns becomes the value for the next handler. If a handler returns a promise, the chain waits for it.',
          'If a handler throws, or a promise in the chain rejects, the chain jumps to the nearest `catch`. The `then` handlers in between are skipped.',
          { diagram: 'promise-chain' },
          {
            code: `fetch('/user.json')
  .then((response) => response.json()) // returns a promise: the chain waits
  .then((user) => fetch(\`/avatars/\${user.id}\`))
  .then((response) => response.blob())
  .catch((error) => console.error(error)) // network and thrown errors land here; a 404 does not reject, check response.ok
  .finally(() => hideSpinner());`,
          },
          'A rejection that no handler catches is an unhandled rejection. The check happens after the microtask queue has run empty. If the rejection is still unhandled, the browser fires the `unhandledrejection` event. Node.js (version 15 and later) crashes the process by default. In the browser, a `catch` added later, for example inside a timer, still receives the error, and the browser fires `rejectionhandled`. In Node.js it never gets the chance: the process has already crashed.',
          {
            note: 'Always end a chain with `catch`, or use `try…catch` with `await`. Without a handler, errors get lost.',
          },
        ],
        practice: [
          { mode: 'browser', slug: 'promise-chains' },
          { mode: 'browser', slug: 'promise-errors' },
          { mode: 'browser', slug: 'promise-reject-catch' },
        ],
      },
      {
        id: 'promise-api',
        title: 'Promise.all, allSettled, race and any',
        blocks: [
          'Four methods on `Promise` combine several promises into one. They differ in when the combined promise settles. Take three requests as an example. A succeeds after 30 ms. B fails after 50 ms. C succeeds after 80 ms.',
          { diagram: 'combinators' },
          {
            points: [
              '`Promise.all`: waits until every promise fulfills, then fulfills with all values in the original order. It rejects as soon as one promise rejects, with that promise’s error.',
              '`Promise.allSettled`: waits for all of them and never rejects. For each promise you get `{ status, value }` or `{ status, reason }`.',
              '`Promise.race`: settles the same way as the first promise that settles, whether it fulfills or rejects.',
              '`Promise.any`: fulfills with the value of the first promise that fulfills; rejections are skipped. It rejects with an `AggregateError` only if every promise rejects.',
            ],
          },
          {
            note: 'The other requests keep running after `all` rejects or `race` settles, because a promise cannot be cancelled. Use `AbortController` to stop a `fetch`.',
          },
        ],
        practice: [{ mode: 'browser', slug: 'promise-all-vs-race' }],
      },
      {
        id: 'promisify',
        title: 'Promisification',
        blocks: [
          'Promisification means turning a callback API into one that returns a promise. You wrap the old function: return a new promise, and call `resolve` or `reject` from the callback. Node.js has this built in as `util.promisify`. Many core Node.js modules also come in a promise version, such as `fs/promises`.',
          {
            code: `function loadScriptAsync(src) {
  return new Promise((resolve, reject) => {
    loadScript(src, (error, script) => {
      if (error) reject(error);
      else resolve(script);
    });
  });
}

loadScriptAsync('/a.js').then(() => loadScriptAsync('/b.js'));`,
          },
        ],
      },
      {
        id: 'async-await',
        title: 'async and await',
        blocks: [
          'An `async` function always returns a promise. Inside it, `await` pauses the function until a promise settles. Then `await` gives you the value. If the promise rejects, `await` throws the error instead, and `try…catch` can catch it. The code reads from top to bottom, like synchronous code.',
          {
            code: `async function showAvatar() {
  try {
    const response = await fetch('/user.json');
    const user = await response.json();
    return user.avatarUrl;
  } catch (error) {
    console.error(error);
  }
}`,
          },
          'Pausing does not block the thread. At `await`, the function leaves the call stack, and its caller keeps running. When the awaited promise settles, the rest of the function is queued as a microtask. The function continues from there.',
          { diagram: 'await' },
          {
            points: [
              'An `async` function runs synchronously until its first `await`.',
              'The code after `await` always runs as a microtask, even for `await 2` or `await null`.',
              'Requests that do not depend on each other should not wait for each other. Start them together with `await Promise.all([a(), b()])`.',
            ],
          },
          {
            quiz: 'In what order are the letters printed?',
            code: `async function f() {
  console.log('B');
  await null;
  console.log('D');
}
console.log('A');
f();
console.log('C');`,
            answer:
              'A, B, C, D. An async function runs synchronously up to its first `await`. The rest continues as a microtask after the script ends.',
          },
        ],
        practice: [
          { mode: 'browser', slug: 'async-await' },
          { mode: 'browser', slug: 'quiz-two-async-functions' },
        ],
      },
      {
        id: 'async-iteration',
        title: 'Async iteration',
        blocks: [
          'Sometimes data arrives piece by piece, such as pages from an API or chunks of a file. `for await…of` loops over such data and awaits each piece. An `async function*`, called an async generator, produces such a sequence. Inside it you can use `await`, and you hand out each value with `yield`.',
          {
            code: `async function* pages(url) {
  while (url) {
    const response = await fetch(url);
    yield await response.json();
    url = nextPageUrl(response); // null after the last page
  }
}

for await (const page of pages('/commits')) {
  console.log(page.length);
}`,
          },
          'For each piece, the loop calls `next()` on the generator, and each call returns a promise. So every step goes through the microtask queue, like any other `await`. A plain `for…of` loop and the spread syntax `...` cannot read such a sequence.',
        ],
      },
    ],
  },
  {
    title: 'The event loop: tasks, microtasks and rendering',
    chapters: [
      {
        id: 'tasks-and-microtasks',
        title: 'Tasks and microtasks',
        blocks: [
          'Queued work comes in two kinds. Tasks (also called macrotasks) are independent jobs. Examples: running a script, handling an event, a `setTimeout` or `setInterval` callback, a network callback, a `postMessage` message. Tasks wait in a task queue. In fact each kind of task (timers, user input, network) has its own queue; the diagrams draw them as one.',
          'Microtasks are small follow-ups to the code that just ran. Examples: promise handlers (`then`, `catch`, `finally`), the rest of an async function after `await`, `queueMicrotask` callbacks and `MutationObserver` callbacks. Microtasks wait in the microtask queue. The ECMAScript spec calls promise callbacks jobs.',
          'Think of a doctor who sees patients one by one. Each patient is a task. A short question at the end of a visit is a microtask: the doctor answers all of them before calling the next patient.',
          {
            points: [
              'Right after every task, the engine runs every microtask. Only then does it take the next task, render or handle any event.',
              'Microtasks added by other microtasks run in the same pass. So the microtask queue is always empty before the next task.',
              'More precisely, microtasks run whenever the call stack becomes empty. That is after every task, and also between two listeners of a real user click.',
              'An endless chain of microtasks starves everything else: no timers, no clicks, no rendering.',
            ],
          },
          {
            code: `setTimeout(() => console.log('timeout'));
Promise.resolve().then(() => console.log('promise'));
queueMicrotask(() => console.log('microtask'));
console.log('code');`,
            output: 'code\npromise\nmicrotask\ntimeout',
          },
          {
            quiz: 'In what order are the lines printed?',
            code: `setTimeout(() => console.log('timeout'), 0);
Promise.resolve().then(() => console.log('promise'));
console.log('sync');`,
            answer:
              'sync, promise, timeout. When the script ends, every microtask runs before the next task, and the timer callback is a task.',
          },
        ],
        practice: [
          { mode: 'browser', slug: 'quiz-timer-from-microtask' },
          { mode: 'browser', slug: 'microtask-starvation' },
        ],
      },
      {
        id: 'browser-loop',
        title: 'The browser event loop',
        blocks: [
          'The event loop is an endless loop: the engine waits for a task, runs it, and waits again. While it waits, it uses almost no CPU. Each turn of the loop has three steps. It takes one task. Then it runs every microtask. Then it lets the browser render, if a new frame is due. A frame here is one picture of the page on the screen. It has nothing to do with stack frames.',
          { diagram: 'browser-loop' },
          {
            title: P,
            code: `while (true) {
  if (taskQueue.length > 0) {
    const task = taskQueue.takeOldest(); // the script, a click, a timer…
    run(task); // until the call stack is empty

    while (microtaskQueue.length > 0) {
      run(microtaskQueue.takeOldest()); // then, await, queueMicrotask
    }
  }

  if (isFrameDue()) { // about every 16.7 ms at 60 Hz
    for (const callback of animationFrameCallbacks.takeAll()) run(callback); // requestAnimationFrame
    render(); // style → layout → paint
  }

  waitUntil(() => taskQueue.length > 0 || isFrameDue()); // sleep: almost no CPU
}`,
          },
          {
            points: [
              'The browser may serve its task queues in any order. But tasks from the same source always keep their order.',
              'Rendering never happens in the middle of a task, however long the task runs. DOM changes appear on screen only after the task and its microtasks are done.',
              '`requestAnimationFrame` (rAF) callbacks run right before rendering. Callbacks added during that step wait for the next frame.',
              'A task that runs for too long freezes the page. Clicks wait, and nothing repaints. After a while, the browser offers to stop the script.',
            ],
          },
          {
            quiz: 'A microtask keeps queuing a new microtask, forever. Does the page repaint?',
            answer:
              'No. The loop empties the microtask queue completely before it can render, so the tab freezes, just as with an endless synchronous loop.',
          },
        ],
        practice: [
          { mode: 'browser', slug: 'raf-and-rendering' },
          { mode: 'browser', slug: 'all-together' },
        ],
      },
      {
        id: 'timers',
        title: 'Timers: setTimeout and setInterval',
        blocks: [
          '`setTimeout(fn, ms)` runs `fn` once, no sooner than `ms` milliseconds later. `setInterval(fn, ms)` runs it again and again. Both return an id (in Node.js, a `Timeout` object). Pass that id to `clearTimeout` or `clearInterval` to cancel the timer.',
          'The delay is a minimum, not a guarantee. When the time is up, the callback still waits. The call stack must be empty, and the tasks queued before it must run first.',
          'There are two ways to repeat work, and they behave differently when the callback is slow. `setInterval` counts from the start of one run to the start of the next. So the rest between runs is whatever the callback leaves of the interval: 100 − 60 = 40 ms in the chart, and none at all once the callback takes 100 ms or more. A nested `setTimeout` schedules the next run when the current one ends. So the gap between runs stays fixed.',
          { diagram: 'timers' },
          {
            code: `// setInterval: starts every 100 ms, whatever the callback costs
setInterval(work, 100);

// nested setTimeout: always 100 ms of rest between runs
setTimeout(function tick() {
  work();
  setTimeout(tick, 100);
}, 100);`,
          },
          {
            points: [
              '`setTimeout(fn, 0)` does not run now. It runs after the current code and all microtasks.',
              'Once timers are nested about five levels deep, browsers wait at least 4 ms, even for a delay of 0. Node.js has no such rule, but it turns a delay of 0 into 1 ms.',
              'Pass the function, not its result: `setTimeout(work, 100)`, not `setTimeout(work(), 100)`.',
              'Background tabs and battery saving can stretch timers to a second or more.',
            ],
          },
        ],
        practice: [
          { mode: 'browser', slug: 'nested-settimeout-clamp' },
          { mode: 'browser', slug: 'quiz-resolve-in-timer' },
        ],
      },
      {
        id: 'frames',
        title: 'Frames and the 16 ms budget',
        blocks: [
          'A screen shows the page as a series of still pictures, called frames, like a flip book. A 60 Hz screen shows a new frame about every 16.7 ms (1000 ms ÷ 60). In each frame the browser has a lot to do. It runs your tasks and microtasks, then the `requestAnimationFrame` callbacks. Then it recomputes styles, lays out the page and paints it.',
          { code: '1000 ms ÷ 60 frames ≈ 16.7 ms per frame' },
          { diagram: 'frame-budget' },
          'So an event handler should finish well under 16.7 ms. The browser needs part of every frame for its own work. A task that runs longer makes the page skip frames. Animations stutter, and clicks feel slow.',
        ],
        practice: [{ mode: 'browser', slug: 'book-1-2-blocking' }],
      },
      {
        id: 'splitting-work',
        title: 'Splitting heavy work',
        blocks: [
          'A heavy computation blocks everything while it runs. Examples are highlighting a large file or counting to a billion. The fix is to split the work into chunks. Schedule each chunk as its own task with `setTimeout`. Between chunks, the event loop handles clicks, and the browser can repaint. The total time stays about the same.',
          {
            code: `let i = 0;

function count() {
  // Schedule the next chunk first, so the 4 ms minimum wait overlaps this chunk's work.
  if (i < 1e9 - 1e6) setTimeout(count);

  do {
    i++;
  } while (i % 1e6 !== 0); // one chunk: a million steps

  progress.textContent = i; // painted between chunks
}

count();`,
          },
          { diagram: 'chunking' },
          {
            points: [
              'Chunks make progress visible: the browser paints the new value between two tasks.',
              'Chunks scheduled with `queueMicrotask` do not help. Microtasks run back to back, so the page paints only at the end.',
              'Some work is too heavy even in chunks. For that, use a Web Worker.',
            ],
          },
        ],
        practice: [
          { mode: 'browser', slug: 'chunks-with-tasks' },
          { mode: 'browser', slug: 'chunks-with-microtasks' },
        ],
      },
    ],
  },
  {
    title: 'Node.js and other threads',
    chapters: [
      {
        id: 'node-loop',
        title: 'The Node.js event loop',
        blocks: [
          'Node.js uses the same idea in a different shape. Its loop comes from the libuv library. The loop goes through phases in a fixed order, and each phase has its own queue. The phases are: timers, pending callbacks, idle and prepare, poll, check, and close callbacks.',
          'Node.js also has a second microtask-like queue, for `process.nextTick`. When the stack empties, Node.js runs every nextTick callback first, then every promise callback, and repeats until both queues are empty. One exception: in an ES module (`.mjs` or `"type": "module"`), the main code itself runs as a promise job, so promise callbacks queued there run before nextTick callbacks.',
          { diagram: 'node-loop' },
          {
            title: P,
            code: `runMainModule(); // all synchronous code first (a CommonJS module)
drainMicrotasks(); // all nextTicks, then all promises; repeat until both are empty

while (loopIsAlive()) { // timers, I/O or handles left
  for (const phase of [timers, pending, idlePrepare, poll, check, close]) {
    for (const callback of phase.readyCallbacks()) {
      run(callback);
      drainMicrotasks(); // after EVERY callback: nextTicks first, then promises
    }
  }
}
// nothing left: the process exits`,
          },
          {
            points: [
              '`setImmediate` runs in the check phase, right after poll. If you call it from an I/O (input/output: files, network) callback, it always runs before any timer.',
              'In the main module, the order of `setTimeout(fn, 0)` and `setImmediate(fn)` is not guaranteed. It depends on how fast the process starts.',
              'File system, crypto, `dns.lookup` and zlib work runs in the libuv thread pool. The pool has 4 threads by default; `UV_THREADPOOL_SIZE` changes that. The result comes back in the poll phase.',
              'Recursive `process.nextTick` starves the loop, just like endless microtasks. Recursive `setImmediate` does not, because each call waits for the next check phase.',
            ],
          },
          {
            quiz: 'In a CommonJS module, in what order are the lines printed?',
            code: `setImmediate(() => console.log('immediate'));
process.nextTick(() => console.log('tick'));
Promise.resolve().then(() => console.log('promise'));`,
            answer:
              'tick, promise, immediate. The nextTick queue empties first, then the promise microtasks. `setImmediate` waits for the check phase.',
          },
        ],
        practice: [
          { mode: 'node', slug: 'nexttick-vs-promise' },
          { mode: 'node', slug: 'settimeout-vs-setimmediate' },
          { mode: 'node', slug: 'thread-pool' },
          { mode: 'node', slug: 'all-together' },
        ],
      },
      {
        id: 'workers',
        title: 'Web Workers: a second event loop',
        blocks: [
          'Some long computations must not block the page. For them, use a Web Worker. A worker runs in its own thread, with its own call stack, heap and event loop. Node.js has the same idea in `worker_threads`.',
          { diagram: 'workers' },
          'The page and the worker never share variables (`SharedArrayBuffer` is the one deliberate exception). They talk only by sending messages. `postMessage` copies the data (or transfers an `ArrayBuffer`) and adds a message task to the other side’s queue. Workers have no access to the DOM, so use them for computation. Several workers can use several CPU cores at once.',
          {
            title: P,
            code: `// inside a worker: its own thread, no rendering step
while (true) {
  const task = taskQueue.takeOldest(); // e.g. a message from the page
  run(task);

  while (microtaskQueue.length > 0) {
    run(microtaskQueue.takeOldest());
  }
}`,
          },
          {
            code: `// main.js
const worker = new Worker('worker.js');
worker.postMessage(1e8);
worker.onmessage = (event) => console.log('sum:', event.data);

// worker.js
onmessage = (event) => {
  let sum = 0;
  for (let i = 0; i < event.data; i++) sum += i;
  postMessage(sum); // the page stayed responsive the whole time
};`,
          },
        ],
      },
      {
        id: 'summary',
        title: 'Summary',
        blocks: [
          'The rules that decide almost every ordering question:',
          {
            points: [
              'Synchronous code runs to the end. Nothing interrupts it: not a 0 ms timer, not a click, not a finished request.',
              'Asynchronous calls run their synchronous half now. They queue their callback for later.',
              'After each task, all microtasks run, including the ones they add.',
              'The browser takes one task per loop turn. It renders between tasks, when a frame is due.',
              'To give the browser room, split work with `setTimeout`. To run code right after the current code but before rendering, use `queueMicrotask`.',
              'Node.js runs its loop in phases. After every callback, it empties the nextTick queue, then the promise queue.',
              'Truly parallel work needs another thread: a Web Worker in the browser, `worker_threads` or the thread pool in Node.js.',
            ],
          },
        ],
        practice: [
          { mode: 'browser', slug: 'quiz-promise-and-timer' },
          { mode: 'node', slug: 'quiz-interval-and-chain' },
        ],
      },
    ],
  },
] as const satisfies readonly { readonly title: string; readonly chapters: readonly Chapter[] }[];

/** Text inside the diagrams. Keep labels short: they sit in fixed-size SVG boxes. */
export const diagrams = {
  processThread: {
    caption: 'A process is the whole trip; its steps happen one after another on one thread.',
    process: 'process: the trip from A to B',
    start: 'A',
    end: 'B',
    steps: ['start the engine', 'steer', 'check the map'],
    thread: 'one thread: one step at a time',
    narration: [
      'Step 1 runs: start the engine. Nothing else happens meanwhile.',
      'Step 2 starts only after step 1 has finished.',
      'Step 3 runs last.',
      'Arrived. Every step ran, one at a time: that is one thread.',
    ],
  },
  runtime: {
    caption:
      'The JavaScript runtime: the engine (heap and call stack), the APIs around it, and the queues the event loop reads.',
    engine: 'JavaScript engine',
    heap: 'Heap',
    stack: 'Call stack',
    apis: 'Web APIs / libuv',
    apiItems: ['timers', 'fetch', 'DOM events'],
    micro: 'Microtask queue',
    tasks: 'Task queue',
    loop: 'event loop',
    call: 'setTimeout(cb)',
    narration: [
      'The script calls `setTimeout(cb)`: a frame goes on the call stack.',
      'The timer moves to the Web APIs. `setTimeout` returns at once, and the script goes on.',
      'The timer counts outside JavaScript, while JavaScript is busy with other work.',
      'Time is up: `cb` joins the task queue and waits for its turn.',
      'The call stack is empty, so the event loop moves `cb` onto it, and `cb` runs.',
      '`cb` has returned. The call stack is empty again.',
    ],
  },
  queue: {
    caption: 'A queue: items join at the back and leave from the front, in arrival order.',
    title: 'FIFO: first in, first out',
    enqueue: 'enqueue',
    dequeue: 'dequeue',
    back: 'back',
    front: 'front',
    summary:
      'Boxes A to H join the belt at the back, move one slot forward per beat, and leave from the front in the same order they came in.',
  },
  stack: {
    caption: 'A stack: frames are pushed onto the top and popped from the top; the bottom is fixed.',
    title: 'LIFO: last in, first out',
    push: 'push',
    pop: 'pop',
    top: 'top',
    bottom: 'the bottom is fixed',
    frame: 'frame',
    narration: [
      'push A: A is the only frame, so it is the top.',
      'push B: B goes on top of A.',
      'push C: C is now the top.',
      'Only the top frame can be taken off.',
      'pop: C, the last one in, leaves first.',
      'pop: B leaves next.',
      'pop: A, the first one in, leaves last.',
      'The stack is empty.',
    ],
  },
  heap: {
    caption:
      'Frames on the stack hold references; the objects themselves live in the heap, in no particular order.',
    stack: 'Call stack',
    heap: 'Heap: no order, stores objects',
    gc: 'no references: freed',
    narration: [
      'Variables in the frames point to objects in the heap. `u` and `user` point to the same object.',
      'Nothing points to `{ old }` any more, so the garbage collector frees its memory.',
      'Its memory can be used for new objects.',
    ],
  },
  callStack: {
    caption: 'The call stack while `printSquare(4)` runs: each call pushes a frame, each return pops one.',
    stack: 'Call stack',
    console: 'Console',
    narration: [
      'The script starts. Line 11 calls `printSquare(4)`.',
      '`printSquare(4)` is pushed. It calls `square(4)` and waits.',
      '`square(4)` is pushed. It calls `multiply(4, 4)` and waits.',
      '`multiply(4, 4)` is on top: it is the only function running. It returns 16.',
      '`multiply` is popped. `square` continues and returns 16.',
      '`square` is popped. `printSquare` continues with `squared = 16`.',
      '`console.log(16)` is pushed, prints 16 and is popped.',
      '`printSquare` returns and is popped.',
      'The script ends. The call stack is empty.',
    ],
  },
  stackTrace: {
    caption: 'An uncaught error prints the stack at the moment it was thrown, from the top frame down.',
    stack: 'Call stack',
    console: 'Console',
    narration: [
      'Line 10 calls `baz()`.',
      '`baz` is pushed and calls `bar()`.',
      '`bar` is pushed and calls `foo()`.',
      '`foo` is pushed and throws an error.',
      'Nobody catches it. The console prints the stack as it was: the top frame first.',
      'The error removes every frame on its way out, and the script stops.',
    ],
  },
  stackOverflow: {
    caption: 'Recursion without a stop condition pushes frames until the stack is full.',
    stack: 'Call stack',
    limit: 'stack size limit',
    narration: [
      'The script calls `countDown(3)`.',
      'Each `countDown` calls itself again before returning, so frames only pile up.',
      'The next frame crosses the stack size limit.',
      'The engine throws `RangeError: Maximum call stack size exceeded`.',
    ],
  },
  syncAsync: {
    caption:
      'What runs now and what runs later: creating a promise or calling fetch is synchronous; the handlers are not.',
    now: 'runs now: synchronous',
    later: 'runs later: asynchronous',
    narration: [
      'The "now" lines run first: the executor and the `fetch` call itself.',
      '`.then` itself is called now. Later, after the current code has finished, the functions passed to it run.',
    ],
  },
  promiseStates: {
    caption: 'A promise settles once: pending turns into fulfilled or rejected, and never changes again.',
    pending: 'pending',
    fulfilled: 'fulfilled',
    rejected: 'rejected',
    resolve: 'resolve(value)',
    reject: 'reject(error)',
    settled: 'settled: final',
    then: '.then(onFulfilled)',
    catch: '.catch(onRejected)',
    narration: [
      'A new promise starts out pending.',
      '`resolve(value)`: it becomes fulfilled, and `.then` handlers get the value.',
      'Once settled, it never changes again.',
      'Another promise, also pending.',
      '`reject(error)`: it becomes rejected, and `.catch` handlers get the error.',
      'Settled for good.',
    ],
  },
  promiseChain: {
    caption:
      'A value flows from handler to handler. An error skips the `then` handlers and lands in the nearest `catch`.',
    ok: 'value',
    fail: 'error',
    skipped: 'skipped',
    summary:
      'Top row: a value passes through promise, .then(a), .then(b), skips .catch(c) and reaches .then(d). Bottom row: the promise rejects, .then(a) and .then(b) are skipped, .catch(c) handles the error, and .then(d) runs with the value catch returned.',
  },
  combinators: {
    caption:
      'When each combinator settles for A (fulfills at 30 ms), B (rejects at 50 ms) and C (fulfills at 80 ms).',
    inputs: 'inputs',
    fulfilled: 'fulfills',
    rejected: 'rejects',
    ms: 'ms',
    summary:
      'A fulfills at 30 ms, B rejects at 50 ms, C fulfills at 80 ms. Promise.all rejects at 50 ms with B’s error. Promise.allSettled fulfills at 80 ms with all three results. Promise.race fulfills at 30 ms with A. Promise.any fulfills at 30 ms with A.',
  },
  await: {
    caption:
      'At `await` the async function leaves the stack; the caller continues, and the rest of the function resumes later as a microtask.',
    caller: 'caller',
    fn: 'async function',
    paused: 'paused: not on the stack',
    resumes: 'resumes as a microtask',
    continues: 'caller keeps running',
    stack: 'Call stack',
    console: 'Console',
    narration: [
      '`f()` is called, and its frame goes on the call stack.',
      '`f` logs "f: start".',
      '`await`: `f` pauses and leaves the stack. The rest of `f` will run as a microtask.',
      'The caller is not blocked: it keeps going and logs "caller".',
      'The script ends and the stack is empty. The microtask runs: `f` resumes after `await`.',
      '`f` logs "f: resumed" and returns.',
      'Done.',
    ],
  },
  timers: {
    caption:
      'A 60 ms callback repeated every 100 ms: setInterval starts runs on a fixed beat; nested setTimeout keeps a fixed gap.',
    interval: 'setInterval(work, 100)',
    nested: 'nested setTimeout(work, 100)',
    run: 'work',
    gap: (ms: number) => `${ms} ms gap`,
    ms: 'ms',
    summary:
      'setInterval starts the 60 ms work at 100, 200, 300 and 400 ms, leaving 40 ms gaps. Nested setTimeout starts it at 100, 260 and 420 ms, always leaving a 100 ms gap.',
  },
  browserLoop: {
    caption:
      'One turn of the browser event loop: one task, every microtask, then rendering if a frame is due.',
    task: 'one task',
    micro: 'all microtasks',
    render: 'render if due',
    raf: 'rAF → style → layout → paint',
    until: 'until the queue is empty',
    wait: 'wait for a task or a frame',
    narration: [
      'Take the oldest task from the task queue and run it to the end.',
      'Run every microtask, including new ones added along the way, until the queue is empty.',
      'If a frame is due (about every 16.7 ms), render: rAF callbacks, style, layout, paint.',
      'Back to the start: wait for the next task or the next frame.',
    ],
  },
  frameBudget: {
    caption:
      'Frames every 16.7 ms. Short tasks leave room to render every frame; a 40 ms task makes the browser skip two.',
    short: 'short tasks',
    long: 'one 40 ms task',
    task: 'task',
    rendered: 'frame rendered',
    missed: 'frame missed',
    summary:
      'Frames are due at 16.7, 33.3, 50, 66.7 and 83.3 ms. With short tasks every frame is rendered. A single task from 2 to 42 ms blocks the frames at 16.7 and 33.3 ms; the next one is rendered at 50 ms.',
    ms: 'ms',
  },
  chunking: {
    caption:
      'The same work three ways. A click arrives at 25 ms: only chunks in tasks let the page react and paint in time.',
    rows: ['one long task', 'chunks with setTimeout', 'chunks with queueMicrotask'],
    work: 'work',
    paint: 'paint',
    click: 'click',
    handled: 'click handled',
    summary:
      'A click arrives at 25 ms. One long task (0 to 80 ms) handles it at 80 ms and paints once at the end. Chunks scheduled with setTimeout leave a short gap after each 10 ms chunk, so the click is handled at 32 ms and the page paints between chunks. Chunks scheduled with queueMicrotask run back to back, so the click waits until 80 ms, like the long task.',
    ms: 'ms',
  },
  nodeLoop: {
    caption:
      'Node.js: main code first, then the loop phases. After every callback, nextTick callbacks and then promise callbacks run.',
    main: 'main module',
    phases: ['timers', 'pending', 'idle, prepare', 'poll', 'check', 'close'],
    notes: ['setTimeout', 'system errors', 'internal', 'I/O, waits here', 'setImmediate', "on('close')"],
    between: 'after every callback',
    tick: 'nextTick',
    promise: 'promises',
    exit: 'nothing left: exit',
    narration: [
      'The main module runs first, then every nextTick and promise callback.',
      'timers: callbacks of `setTimeout` and `setInterval` whose time is up.',
      'pending: callbacks put off from the previous turn, such as some system errors.',
      'idle, prepare: used inside Node.js only.',
      'poll: I/O callbacks. When there is nothing else to do, Node.js waits here.',
      'check: `setImmediate` callbacks.',
      "close: close events, such as `socket.on('close')`.",
    ],
  },
  workers: {
    caption:
      'A worker has its own thread, stack, heap and event loop. The two sides talk only through messages.',
    main: 'Main thread',
    worker: 'Worker thread',
    parts: ['call stack', 'heap', 'event loop'],
    dom: 'DOM',
    noDom: 'no DOM',
    toWorker: 'postMessage(data)',
    toMain: 'message event',
    narration: [
      'The page calls `postMessage(data)`: a copy of the data goes to the worker’s queue.',
      'The worker computes on its own thread. The page stays responsive.',
      'The worker posts the result back. It arrives as a `message` event.',
    ],
  },
} as const;

/** Every translatable table above; src/data/<locale>/theory.ts exports the same shape. */
export const theory = { page: theoryPage, parts, diagrams };
export type TheoryStrings = Widen<typeof theory>;
