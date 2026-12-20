---
title: 'Resolved and rejected promises'
slug: promise-reject-catch
order: 5
group: promises
realNodeCheck: true
summary: 'then and catch handlers are both microtasks; they run in the order their promises settle.'
expected:
  - "sync"
  - "then: ok"
  - "catch: boom"
  - "timeout"
---

```js
setTimeout(() => console.log('timeout'), 0);

Promise.resolve('ok').then((v) => console.log('then:', v));
Promise.reject(new Error('boom')).catch((e) => console.log('catch:', e.message));

console.log('sync');
```
