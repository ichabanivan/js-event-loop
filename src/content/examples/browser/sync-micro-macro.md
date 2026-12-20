---
title: 'Sync code → microtasks → macrotasks'
slug: sync-micro-macro
order: 4
group: basics
realNodeCheck: true
summary: 'Synchronous code runs first, then every microtask, and only then the next macrotask.'
expected:
  - '1: sync'
  - '2: sync'
  - '3: then — microtask'
  - '4: queueMicrotask'
  - '5: setTimeout — macrotask'
---

```js
console.log('1: sync');

setTimeout(() => console.log('5: setTimeout — macrotask'), 0);

Promise.resolve().then(() => console.log('3: then — microtask'));

queueMicrotask(() => console.log('4: queueMicrotask'));

console.log('2: sync');
```
