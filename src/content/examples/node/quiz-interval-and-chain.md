---
title: 'Quiz: setInterval, timers and a promise chain'
slug: quiz-interval-and-chain
order: 11
group: practice
realNodeCheck: true
summary: 'An interval, nested timers and a promise chain that waits for a timer: each timers phase runs the due timers, and the microtasks run after every callback.'
expected:
  - 'then 1'
  - 'then 2'
  - 'setInterval'
  - 'setTimeout'
  - 'then 4'
  - 'then 3'
  - 'setInterval'
  - 'setTimeout 2'
---

```js
// Practice: write down the order you expect before you press Step.
const intervalId = setInterval(() => {
  console.log('setInterval');
}, 0);
setTimeout(() => {
  console.log('setTimeout');
  const promise = new Promise((resolve) => {
    resolve('then 4');
  });
  promise.then((value) => {
    console.log(value);
    setTimeout(() => {
      console.log('setTimeout 2');
      clearInterval(intervalId);
    }, 0);
  });
}, 0);
const promise = new Promise((resolve) => {
  resolve('then 1');
});
promise
  .then((value) => {
    console.log(value);
    return 'then 2';
  })
  .then((value) => {
    console.log(value);
    return new Promise((resolve) => {
      setTimeout(resolve, 0, 'then 3');
    });
  })
  .then((value) => {
    console.log(value);
  });
```

### Answer

1. Main code creates an interval and a timer (both 0 ms, so 1 ms in Node.js) and a promise that is already resolved with `then 1`.
2. After main, the promise queue runs: `then 1`, then the next handler in the chain, `then 2`. That handler returns a new promise that resolves from a third timer, so the chain now waits for it.
3. As soon as the timers are due (the first timers phase comes too early, before 1 ms has passed), one timers phase runs them in the order they were created: the interval prints `setInterval`. The timer prints `setTimeout` and resolves a promise. Its handler runs right after that callback, prints `then 4` and schedules `setTimeout 2`. The third timer resolves the chain, so `then 3` prints right after it.
4. The interval fires again in the next timers phase: `setInterval`. Then `setTimeout 2` prints and clears the interval, so nothing is left and the process exits.

The rule: in Node.js the microtask queues are drained after every single callback, not only after a whole phase.
