---
title: 'Quiz: two async functions taking turns'
slug: quiz-two-async-functions
order: 22
group: practice
realNodeCheck: true
summary: 'Two async functions run synchronously until their first await, then take turns through the microtask queue.'
expected:
  - '0'
  - '1'
  - '5'
  - '6'
  - '10'
  - '2'
  - '7'
  - '3'
  - '4'
  - '8'
  - '9'
---

```js
// Practice: write down the order you expect before you press Step.
(async () => {
  console.log(0);

  (async () => {
    console.log(1);
    console.log(await 2);
    console.log(await 3);
    console.log(4);
  })();

  console.log(5);

  (async () => {
    console.log(6);
    console.log(await 7);
    console.log(await 8);
    console.log(9);
  })();

  console.log(10);
})();
```

### Answer

1. The outer async function runs at once and prints `0`.
2. The first inner function prints `1` and pauses at `await 2`. Its continuation becomes a microtask.
3. `5` prints. The second inner function prints `6` and pauses at `await 7`, which queues a second microtask. `10` prints.
4. The microtasks run in the order they were queued: the first function prints `2` and pauses again at `await 3`. That queues a new microtask behind the second function's.
5. The second function prints `7` and pauses at `await 8`.
6. The first function resumes, prints `3`, and then `4` with no more awaits. The second one finishes: `8`, `9`.

The rule: each `await` sends the rest of the function to the back of the microtask queue, so two async functions interleave one step at a time.
