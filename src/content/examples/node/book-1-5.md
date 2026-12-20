---
title: 'Book: one script across all phases'
slug: book-1-5
order: 3
group: phases
realNodeCheck: true
summary: 'Callbacks from main, nextTick, promises, the check phase and an fs.readFile callback interleave across loop phases, and the I/O callback''s position depends on how fast the file read finishes.'
expected:
  - '8'
  - '3'
  - '2'
  - '4'
  - '7'
  - '1'
  - '6'
  - '5'
---

```js
const fs = require('fs');

setImmediate(() => console.log(1));
Promise.resolve().then(() => console.log(2));
process.nextTick(() => console.log(3));

fs.readFile(__filename, () => {
  console.log(4);
  setTimeout(() => console.log(5));
  setImmediate(() => console.log(6));
  process.nextTick(() => console.log(7));
});

console.log(8);
// Node.js 26 prints: 8, 3, 2, 4, 7, 1, 6, 5
// The file is already read by the first poll phase, so 4 runs before setImmediate(1).
// The book printed 8, 3, 2, 1, 4, 7, 6, 5: on older setups the file read finished later.
// Takeaway: where an I/O callback lands relative to other phases depends on I/O timing.
```
