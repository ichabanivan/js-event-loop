---
title: 'Book: a long task delays a timer'
slug: book-1-2-blocking
order: 12
group: rendering
realNodeCheck: true
summary: 'Long synchronous work blocks the call stack, so timers fire late: a timer sets a minimum delay, not an exact time.'
expected:
  - 'B'
  - 'E'
  - 'A'
  - 'D'
  - 'C'
---

```js
// Example 1-2 from "Distributed Systems with Node.js".
// What order, and after how many ms?
setTimeout(() => console.log('A'), 0);
console.log('B');
setTimeout(() => console.log('C'), 100);
setTimeout(() => console.log('D'), 0);

// The book uses a while loop of about 500 ms here.
// blockFor(ms) simulates heavy synchronous work
blockFor(500);

console.log('E');
// Answer: B (1 ms), E (501), A D C (~502). A timer sets a MINIMUM delay
```
