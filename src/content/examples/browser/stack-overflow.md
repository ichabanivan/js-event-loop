---
title: 'Stack overflow'
slug: stack-overflow
order: 3
group: basics
realNodeCheck: false
summary: 'A function that calls itself with no stop condition pushes frames until the call stack is full, and the engine throws a RangeError.'
expected:
  - 'start'
  - 'Uncaught RangeError: Maximum call stack size exceeded'
---

```js
function countDown(n) {
  // No stop condition: every call pushes one more frame.
  return countDown(n - 1);
}

console.log('start');
countDown(3);
console.log('never printed: the error stops the script');
```
