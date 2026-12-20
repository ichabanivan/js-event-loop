---
title: 'Book: the same with .then()'
slug: book-then-chain
order: 5
group: phases
realNodeCheck: true
summary: 'The previous example rewritten with explicit .then() callbacks prints the same order, which shows what await does under the hood.'
expected:
  - '2'
  - '1'
  - '4'
  - '3'
  - '6'
  - '8'
  - '5'
  - '7'
---

```js
setImmediate(() => console.log(1));
console.log(2);
Promise.resolve().then(() => setTimeout(() => {
  setImmediate(() => console.log(3));
  console.log(4);
  Promise.resolve().then(() => setImmediate(() => {
    setImmediate(() => console.log(5));
    console.log(6);
    Promise.resolve().then(() => {
      setImmediate(() => console.log(7));
      console.log(8);
    });
  }));
}, 0));
// The book's answer: 2, 1, 4, 3, 6, 8, 5, 7
```
