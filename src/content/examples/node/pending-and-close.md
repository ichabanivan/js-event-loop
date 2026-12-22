---
title: 'All phases: pending and close'
slug: pending-and-close
order: 6
group: phases
realNodeCheck: false
summary: 'A refused TCP connection, a timer, a setImmediate and a file read put callbacks into every phase, including pending callbacks and close callbacks.'
---

```js
// Model from the book and the docs: a TCP error → pending, 'close' → close.
// (In real Node, a connect error often arrives in poll; pending is for
//  system errors that the OS defers.)
// This is one possible order. In real Node, 'timers', 'check' and
// 'poll: file read' can swap: it depends on how fast startup and the read are.
const net = require('net');
const fs = require('fs');

const socket = net.connect(1); // nobody listens on port 1
socket.on('error', (err) => console.log('pending: ' + err.code));
socket.on('close', () => console.log('close: socket closed'));

setTimeout(() => console.log('timers'), 0);
setImmediate(() => console.log('check'));
fs.readFile(__filename, () => console.log('poll: file read'));
```
