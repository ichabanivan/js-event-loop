---
title: 'Promise.all vs Promise.race'
slug: promise-all-vs-race
order: 10
group: promises
realNodeCheck: true
summary: 'Promise.all waits for every promise; Promise.race settles with the first one to finish.'
expected:
  - "race: fast"
  - "all: slow, fast"
---

```js
const wait = (ms, value) => new Promise((resolve) => setTimeout(() => resolve(value), ms));

Promise.all([wait(200, 'slow'), wait(50, 'fast')])
  .then((values) => console.log('all:', values.join(', ')));

Promise.race([wait(200, 'slow'), wait(50, 'fast')])
  .then((winner) => console.log('race:', winner));
```
