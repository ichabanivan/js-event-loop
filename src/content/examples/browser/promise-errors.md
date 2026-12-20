---
title: 'Errors in a promise chain'
slug: promise-errors
order: 7
group: promises
realNodeCheck: true
summary: 'A throw inside then skips the following then handlers until the nearest catch; the chain continues after it.'
expected:
  - "sync"
  - "step 1"
  - "caught: step 1 failed"
  - "the chain goes on"
---

```js
Promise.resolve()
  .then(() => {
    console.log('step 1');
    throw new Error('step 1 failed');
  })
  .then(() => console.log('step 2 is skipped'))
  .catch((e) => console.log('caught:', e.message))
  .then(() => console.log('the chain goes on'));

console.log('sync');
```
