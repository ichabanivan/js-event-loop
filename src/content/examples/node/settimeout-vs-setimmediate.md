---
title: 'setTimeout(0) vs setImmediate'
slug: settimeout-vs-setimmediate
order: 2
group: queues
realNodeCheck: false
summary: 'In the main module, the order of setTimeout(0) and setImmediate is not guaranteed, but inside an I/O callback setImmediate always runs first.'
---

```js
const fs = require('fs');

// In the main module, the order is NOT guaranteed:
// a 0 ms timer becomes 1 ms, and whether 1 ms passes before the first timers phase
// depends on how fast the machine is. Here the machine is "fast".
// On a real machine the file read is often slower too, so both main lines
// can print before the io lines.
setTimeout(() => console.log('main: timeout'), 0);
setImmediate(() => console.log('main: immediate'));

// Inside an I/O callback, the order IS guaranteed:
// check always follows poll, and timers come only in the next iteration
fs.readFile(__filename, () => {
  setTimeout(() => console.log('io: timeout'), 0);
  setImmediate(() => console.log('io: immediate'));
});
```
