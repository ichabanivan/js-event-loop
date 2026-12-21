---
title: 'Everything together: every queue and phase'
slug: all-together
order: 10
group: together
realNodeCheck: false
summary: 'One script that uses main code, nextTick, promises, every loop phase and the thread pool, so you can watch each callback reach its own queue.'
expected:
  - 'main starts'
  - 'main ends'
  - 'nextTick'
  - 'promise'
  - 'file read'
  - 'nextTick from the file callback'
  - 'setImmediate'
  - 'setImmediate from the file callback'
  - 'setTimeout 0'
  - 'socket error: ECONNREFUSED'
  - 'socket closed'
  - 'pbkdf2 done'
---

```js
// Every kind of Node.js work in one script.
// Predict the order first; the console tags show where each line came from.
// The TCP part follows the book's model: real Node.js first looks up
// localhost with dns.lookup, so there the error usually arrives later, in poll.
const fs = require('fs');
const crypto = require('crypto');
const net = require('net');

console.log('main starts');

// 0 means 1 ms: not due yet in the first timers phase.
setTimeout(() => console.log('setTimeout 0'), 0);
setImmediate(() => console.log('setImmediate'));
process.nextTick(() => console.log('nextTick'));
Promise.resolve().then(() => console.log('promise'));

fs.readFile(__filename, () => {
  console.log('file read');
  // Same iteration: check comes right after poll.
  setImmediate(() => console.log('setImmediate from the file callback'));
  process.nextTick(() => console.log('nextTick from the file callback'));
});

crypto.pbkdf2('secret', 'salt', 100000, 64, 'sha512', () => {
  console.log('pbkdf2 done');
});

const socket = net.connect(1); // nobody listens on port 1
socket.on('error', (err) => console.log('socket error: ' + err.code));
socket.on('close', () => console.log('socket closed'));

console.log('main ends');
```
