---
title: 'Starvation: endless microtasks'
slug: microtask-starvation
order: 17
group: rendering
realNodeCheck: false
summary: 'A microtask that keeps queuing another microtask starves the event loop, so timers and rendering never get a turn.'
expected: []
---

```js
// Microtasks run until the queue is empty.
// If each one queues another, timers and rendering never get a turn.
setTimeout(() => console.log('I will never run'), 0);

function loop() {
  Promise.resolve().then(loop);
}
loop();
```
