---
title: 'Wrapping setTimeout in a promise'
slug: settimeout-as-promise
order: 11
group: promises
realNodeCheck: true
summary: 'await on a timer-backed promise pauses the async function without blocking the call stack.'
expected:
  - "start"
  - "the stack is free while we wait"
  - "1 second later"
---

```js
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  console.log('start');
  await pause(1000);
  console.log('1 second later');
}

run();
console.log('the stack is free while we wait');
```
