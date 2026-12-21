---
title: 'Quiz: a timer scheduled from a microtask'
slug: quiz-timer-from-microtask
order: 20
group: practice
realNodeCheck: true
summary: 'A setTimeout created inside a microtask joins the end of the task queue, behind the timers the script created.'
expected:
  - '1'
  - '7'
  - '3'
  - '5'
  - '2'
  - '6'
  - '4'
---

```js
// Practice: write down the order you expect before you press Step.
console.log(1);

setTimeout(() => console.log(2));

Promise.resolve().then(() => console.log(3));

Promise.resolve().then(() => setTimeout(() => console.log(4)));

Promise.resolve().then(() => console.log(5));

setTimeout(() => console.log(6));

console.log(7);
```

### Answer

1. The synchronous code prints `1` and `7`.
2. After the script, the task queue holds the timers for `2` and `6`. The microtask queue holds three handlers: log `3`, schedule a timer for `4`, log `5`.
3. The microtasks run in order. `3` prints, the second one adds the timer for `4` to the **end** of the task queue, and `5` prints.
4. The tasks run one per turn: `2`, `6`, then `4`.

The rule: a task scheduled from a microtask waits behind every task that was already queued.
