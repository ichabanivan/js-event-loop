---
title: 'Basics: the call stack and setTimeout'
slug: call-stack-and-settimeout
order: 1
group: basics
realNodeCheck: true
summary: 'Nested calls stack up and unwind on the call stack, and a 0 ms timer still waits until all synchronous code has finished.'
expected:
  - '16'
  - 'end of script'
  - '0 ms timer, but only after all the synchronous code'
---

```js
function multiply(a, b) {
  return a * b;
}
function square(n) {
  return multiply(n, n);
}
function printSquare(n) {
  const result = square(n);
  console.log(result);
}

setTimeout(function timeout() {
  console.log('0 ms timer, but only after all the synchronous code');
}, 0);

printSquare(4);
console.log('end of script');
```
