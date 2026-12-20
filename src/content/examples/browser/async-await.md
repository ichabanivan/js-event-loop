---
title: 'async/await: what really happens'
slug: async-await
order: 8
group: promises
realNodeCheck: true
summary: 'An async function runs synchronously until its first await, and everything after the await runs later as a microtask.'
expected:
  - '1: start'
  - '2: load() starts synchronously!'
  - '3: load() returned a promise; moving on'
  - '4: everything after await is a microtask'
  - '5: timer'
---

```js
async function load() {
  console.log('2: load() starts synchronously!');
  await null;
  console.log('4: everything after await is a microtask');
}

console.log('1: start');
setTimeout(() => console.log('5: timer'), 0);
load();
console.log('3: load() returned a promise; moving on');
```
