---
title: 'A deep call stack'
slug: deep-call-stack
order: 2
group: basics
realNodeCheck: true
summary: 'Each call pushes a frame; the stack unwinds in reverse order before anything else can run.'
expected:
  - "top of the stack"
  - "third returns"
  - "second returns"
  - "first returns"
---

```js
function first() { second(); console.log('first returns'); }
function second() { third(); console.log('second returns'); }
function third() { fourth(); console.log('third returns'); }
function fourth() { console.log('top of the stack'); }

first();
// Frames leave the stack in reverse order: last in, first out.
```
