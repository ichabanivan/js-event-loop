---
title: 'Book: starving the loop with nextTick'
slug: book-nexttick-starvation
order: 9
group: io
realNodeCheck: false
summary: 'A recursive process.nextTick never lets the nextTick queue empty, so the event loop never moves on and the interval never fires.'
expected: []
---

```js
// "Never break up work using process.nextTick()"
// The nextTick queue never empties, so the event loop never even reaches the timers phase.
setInterval(() => console.log('hi'), 10);

const nt_recursive = () => process.nextTick(nt_recursive);
nt_recursive(); // setInterval never runs
```
