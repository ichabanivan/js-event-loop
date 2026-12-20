---
title: 'Timers with different delays'
slug: timers-different-delays
order: 3
group: basics
realNodeCheck: true
summary: 'Timers run in order of expiry, not in the order they were created, and never before the sync code finishes.'
expected:
  - "sync code runs first"
  - "0 ms"
  - "100 ms"
  - "300 ms"
---

```js
setTimeout(() => console.log('300 ms'), 300);
setTimeout(() => console.log('100 ms'), 100);
setTimeout(() => console.log('0 ms'), 0);

console.log('sync code runs first');
```
