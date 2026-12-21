---
title: 'Quiz: resolve inside a timer'
slug: quiz-resolve-in-timer
order: 21
group: practice
realNodeCheck: true
summary: 'A promise resolved inside a timer callback: the rest of that callback runs first, then its then handler, then the next timer.'
expected:
  - '1'
  - '3'
  - '5'
  - '4'
  - '6'
  - '2'
---

```js
// Practice: write down the order you expect before you press Step.
console.log(1);
setTimeout(function timeout1() {
  console.log(2);
}, 100);
new Promise(function promise1(resolve) {
  console.log(3);
  setTimeout(function timeout2() {
    resolve(4);
    console.log(5);
  }, 0);
}).then(function then(val) {
  console.log(val);
});
setTimeout(function timeout3() {
  console.log(6);
}, 0);
```

### Answer

1. `1` prints. `timeout1` waits 100 ms.
2. The executor runs synchronously and prints `3`. It does not resolve yet: it schedules `timeout2` for 0 ms. `timeout3` is scheduled for 0 ms too, after it.
3. `timeout2` is the first task. `resolve(4)` queues the `then` handler as a microtask, but the callback keeps running and prints `5` first.
4. The task is over, so the microtask runs: `4`.
5. Next task: `timeout3` prints `6`. After 100 ms, `timeout1` prints `2`.

The rule: `resolve()` never runs the handlers right away; they wait until the current task finishes.
