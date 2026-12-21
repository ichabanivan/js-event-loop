---
title: 'Everything together: one turn of each kind'
slug: all-together
order: 19
group: together
realNodeCheck: false
summary: 'Sync code, microtasks, a task, a frame and a network response in one script: sync first, then all microtasks, then one task and its microtasks, then rendering, and the response last.'
expected:
  - 'script starts'
  - 'async function, before await'
  - 'script ends'
  - 'then'
  - 'queueMicrotask'
  - 'after await'
  - 'setTimeout 0'
  - 'then inside the timer'
  - 'requestAnimationFrame'
  - 'fetch response'
---

```js
// Every kind of browser work in one script.
// Predict the order first; the console tags show where each line came from.
console.log('script starts');

setTimeout(() => {
  console.log('setTimeout 0');
  Promise.resolve().then(() => console.log('then inside the timer'));
}, 0);

// Waits for the next frame, after the task.
requestAnimationFrame(() => console.log('requestAnimationFrame'));

// The network takes 30 ms.
fetch('/api/user').then(() => console.log('fetch response'));

Promise.resolve().then(() => console.log('then'));
queueMicrotask(() => console.log('queueMicrotask'));

async function load() {
  console.log('async function, before await');
  await null;
  console.log('after await');
}
load();

blockFor(20); // 20 ms of heavy synchronous work
console.log('script ends');
```

### 1. The script is the first task

The browser runs the whole script as one task, top to bottom, on the call stack. `console.log('script starts')` prints at once. Every other line only schedules work:

- `setTimeout(…, 0)` hands a timer to the browser. Even with 0 ms, the callback can only run later, as a separate task.
- `requestAnimationFrame` asks for a callback right before the next frame is painted.
- `fetch` starts a request on the network and returns a pending promise at once. Its `.then` handler waits for the response.
- `Promise.resolve().then(…)` uses a promise that is already fulfilled, so its handler goes straight into the microtask queue. `queueMicrotask` adds a second microtask.
- `load()` is an async function. It runs synchronously until its first `await`, so `async function, before await` prints now. `await null` pauses it, and the rest of `load` becomes a third microtask.

Then `blockFor(20)` keeps the call stack busy for 20 ms. Meanwhile the timer expires and a frame becomes due at about 16 ms, but neither can run: nothing interrupts JavaScript that is still running. Finally `script ends` prints and the stack is empty.

### 2. The microtask checkpoint

When a task ends, the browser runs every microtask before anything else, in the order they were queued, including any that they add: `then`, `queueMicrotask`, `after await`.

### 3. One task: the timer

Now the event loop takes one task from the task queue: the timer callback. It prints `setTimeout 0` and queues a microtask. That task is over, so the microtasks run again: `then inside the timer` prints before anything else, even before rendering.

### 4. Rendering

A frame is due, so the browser runs the `requestAnimationFrame` callbacks and then recalculates styles, lays out and paints. Rendering always happens between tasks, never in the middle of one. In a real browser, whether the timer or the frame comes first after a long script can vary. Each step's own order does not.

### 5. The network

At 30 ms the response arrives (the simulator uses a fixed 30 ms; a real network takes as long as it takes). Settling the `fetch` promise queues its `.then` handler as a microtask, and `fetch response` prints last.

### The rules this example shows

- Synchronous code always runs to the end. A 0 ms timer, a due frame or a finished request cannot interrupt it.
- After every task, including the script itself, the browser runs all microtasks.
- The event loop takes one task per turn.
- Rendering and `requestAnimationFrame` happen between tasks.
