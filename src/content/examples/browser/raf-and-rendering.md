---
title: 'requestAnimationFrame and rendering'
slug: raf-and-rendering
order: 14
group: rendering
realNodeCheck: false
summary: 'requestAnimationFrame callbacks run right before a frame is painted, and microtasks queued inside them run before the paint.'
---

```js
// In real browsers, the order of setTimeout(0) and rAF is not guaranteed.
setTimeout(() => console.log('setTimeout'), 0);

requestAnimationFrame(() => {
  console.log('rAF: right before the frame is painted');
  Promise.resolve().then(() => console.log('microtask inside rAF'));
});

Promise.resolve().then(() => console.log('microtask'));
console.log('sync');
```
