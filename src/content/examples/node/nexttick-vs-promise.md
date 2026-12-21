---
title: 'process.nextTick vs Promise'
slug: nexttick-vs-promise
order: 1
group: queues
realNodeCheck: true
summary: 'The nextTick queue drains before the promise queue, but a nextTick queued from inside a promise callback waits until the promise queue drains. This order is for a CommonJS script; in an ES module the promises run first.'
expected:
  - 'sync'
  - 'nextTick 1'
  - 'nextTick 2'
  - 'promise 1'
  - 'promise 2'
  - 'promise from inside nextTick'
  - 'nextTick from inside a promise'
---

```js
Promise.resolve().then(() => {
  console.log('promise 1');
  process.nextTick(() => console.log('nextTick from inside a promise'));
});
Promise.resolve().then(() => console.log('promise 2'));

process.nextTick(() => console.log('nextTick 1'));
process.nextTick(() => {
  console.log('nextTick 2');
  Promise.resolve().then(() => console.log('promise from inside nextTick'));
});

console.log('sync');
```
