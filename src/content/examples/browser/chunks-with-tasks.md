---
title: 'Heavy work in chunks: tasks'
slug: chunks-with-tasks
order: 13
group: rendering
realNodeCheck: true
summary: 'Splitting work with setTimeout gives the event loop a turn between chunks, so other tasks (and rendering) can run.'
expected:
  - "chunk 1 done"
  - "a click handler gets a turn"
  - "chunk 2 done"
  - "chunk 3 done"
---

```js
// blockFor(ms) simulates CPU-heavy synchronous work.
setTimeout(() => console.log('a click handler gets a turn'), 0);

let chunk = 0;
function work() {
  chunk++;
  blockFor(20);
  console.log('chunk ' + chunk + ' done');
  if (chunk < 3) setTimeout(work, 0);
}
work();
```
