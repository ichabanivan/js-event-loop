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

// 0 means 1 ms. The simulator starts in 0.5 ms, so the timer misses the first timers phase.
// Real Node.js usually starts slower and prints 'setTimeout 0' right after 'promise'.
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

### 1. Main: the module runs before the loop

Node.js first runs the whole file as the main module, before the event loop starts. `main starts` prints, and every other call only schedules work:

- `setTimeout(…, 0)` creates a timer. Node.js turns 0 into 1 ms.
- `setImmediate` adds a callback to the check queue.
- `process.nextTick` adds a callback to the nextTick queue, and `Promise.resolve().then` adds one to the promise queue.
- `fs.readFile` and `crypto.pbkdf2` hand their work to the libuv thread pool (4 threads by default). The callbacks come back later, in the poll phase.
- `net.connect(1)` asks the operating system to open a TCP connection to port 1, where nobody listens.

`main ends` prints, and the main module is done.

### 2. Before the first phase: nextTick, then promises

Before the event loop starts, Node.js drains the nextTick queue and then the promise queue: `nextTick`, then `promise`. (This is the CommonJS order. In ES modules, promise callbacks run first; see the cheat sheet.)

### 3. Iteration 1

- **timers:** startup took about 0.5 ms, so the 1 ms timer is not due yet. The phase finds nothing and moves on. This is why `setTimeout(…, 0)` and `setImmediate` in main code can print in either order: it depends on how fast startup was. On a real machine startup usually takes longer than 1 ms, so real Node.js normally prints `setTimeout 0` here, before `file read`.
- **pending callbacks:** empty.
- **poll:** the file has been read, and its callback runs: `file read`. It schedules a setImmediate and a nextTick. Right after the callback, Node.js drains the nextTick queue: `nextTick from the file callback`. The check queue is not empty, so poll does not wait for more I/O.
- **check:** both setImmediate callbacks run in the order they were added: `setImmediate`, then `setImmediate from the file callback`. A setImmediate scheduled inside an I/O callback always runs in the same iteration, before any timer. That order is guaranteed.
- **close callbacks:** empty.

### 4. Iterations 2 and 3

- **timers:** the timer is due now: `setTimeout 0`.
- **pending callbacks:** the connection was refused. In the book's model, the OS defers this error to the pending phase of the next iteration: `socket error: ECONNREFUSED`. (Real Node.js first resolves `localhost` with `dns.lookup`, so there the error usually arrives later, in poll.)
- **close callbacks:** the failed socket is destroyed, and its 'close' handler runs in the same iteration: `socket closed`.

### 5. Waiting in poll

Only `pbkdf2` is still running in the thread pool. No timers are due and the check queue is empty, so the loop waits in the poll phase. At about 40 ms the hash is done and its callback runs: `pbkdf2 done`. Now there are no timers, no pending I/O and no open handles, so the loop ends and the process exits.

### The rules this example shows

- Main code runs first. Then come the nextTick queue, then the promise queue, and only then the event loop.
- After every callback, Node.js drains nextTick first and then promises.
- Each phase runs its own queue: timers → pending → poll → check → close.
- A setImmediate scheduled from an I/O callback beats any timer.
- Thread pool work (fs, crypto) comes back as a callback in the poll phase.
- When nothing is left to wait for, the process exits.
