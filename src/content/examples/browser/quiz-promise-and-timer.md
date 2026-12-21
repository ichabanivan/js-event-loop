---
title: 'Quiz: a promise, a timer and the script'
slug: quiz-promise-and-timer
order: 20
group: practice
realNodeCheck: true
summary: 'The promise executor runs at once, its then handler is a microtask, and the timer is a task.'
expected:
  - 'creating the promise'
  - 'end of script'
  - 'handling the promise'
  - 'timeout'
---

```js
// Practice: write down the order you expect before you press Step.
setTimeout(function timeout() {
  console.log('timeout');
}, 0);

let p = new Promise(function (resolve) {
  console.log('creating the promise');
  resolve();
});

p.then(function () {
  console.log('handling the promise');
});

console.log('end of script');
```

### Answer

1. `setTimeout` only registers a timer. Its callback will be a task.
2. The function passed to `new Promise` (the executor) runs synchronously, so `creating the promise` prints first. `resolve()` fulfills the promise at once.
3. `p.then(…)` is attached to a fulfilled promise, so its handler goes straight to the microtask queue.
4. `end of script` prints. The script, the first task, is over.
5. Microtasks run before the next task: `handling the promise`.
6. Then the timer task: `timeout`.
