---
title: 'Book: setImmediate does not block the loop'
slug: book-setimmediate-loop
order: 8
group: io
realNodeCheck: false
summary: 'A recursive setImmediate yields to the event loop on every iteration, so timers still run in between.'
---

```js
// A setImmediate scheduled during the check phase goes to the NEXT iteration,
// so timers and I/O get to run in between.
// The counts are simulated (one loop turn takes about 1 ms here);
// real Node.js makes hundreds of turns in 5 ms.
let ticks = 0;
let hi = 0;
const si_recursive = () => {
  ticks++;
  if (hi < 2) setImmediate(si_recursive);
};
si_recursive();

const t = setInterval(() => {
  hi++;
  console.log('hi after ' + ticks + ' setImmediate iterations');
  if (hi === 2) clearInterval(t);
}, 5);
```
