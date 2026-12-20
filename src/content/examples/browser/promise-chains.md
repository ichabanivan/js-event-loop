---
title: 'Promise chains and nested microtasks'
slug: promise-chains
order: 6
group: promises
realNodeCheck: true
summary: 'A microtask queued from inside a then callback joins the same microtask queue and runs before the next link of the chain and before any timer.'
expected:
  - 'sync'
  - 'then 1'
  - 'nested then'
  - 'then 2'
  - 'timeout'
---

```js
setTimeout(() => console.log('timeout'), 0);

Promise.resolve()
  .then(() => {
    console.log('then 1');
    Promise.resolve().then(() => console.log('nested then'));
  })
  .then(() => console.log('then 2'));

console.log('sync');
```
