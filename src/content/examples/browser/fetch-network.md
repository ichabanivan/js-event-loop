---
title: 'fetch: network + promises'
slug: fetch-network
order: 15
group: rendering
realNodeCheck: false
summary: 'fetch hands the request to the network and returns a pending promise at once, so the stack stays free while the request is in flight.'
---

```js
console.log('sending the request');

fetch('/api/user')
  .then(res => res.json())
  .then(user => console.log('got', user));

setTimeout(() => console.log('10 ms timer'), 10);
console.log('request in flight; the stack is free');
```
