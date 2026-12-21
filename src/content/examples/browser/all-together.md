---
title: 'Everything together: one turn of each kind'
slug: all-together
order: 18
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
