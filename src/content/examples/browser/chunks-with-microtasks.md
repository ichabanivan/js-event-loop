---
title: 'Heavy work in chunks: microtasks'
slug: chunks-with-microtasks
order: 14
group: rendering
realNodeCheck: true
summary: 'Splitting work with promises does not help: microtasks run back to back, so other tasks and rendering still wait.'
expected:
  - "chunk 1 done"
  - "chunk 2 done"
  - "chunk 3 done"
  - "a click handler gets a turn"
---

```js
// Same work as the previous example, but chunks continue via Promise.then.
setTimeout(() => console.log('a click handler gets a turn'), 0);

let chunk = 0;
function work() {
  chunk++;
  blockFor(20);
  console.log('chunk ' + chunk + ' done');
  if (chunk < 3) Promise.resolve().then(work);
}
work();
```
