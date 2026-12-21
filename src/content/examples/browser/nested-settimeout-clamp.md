---
title: 'Nested setTimeout: the 4 ms minimum'
slug: nested-settimeout-clamp
order: 17
group: rendering
realNodeCheck: false
summary: 'After 5 levels of nesting, the browser raises setTimeout(fn, 0) to at least 4 ms.'
---

```js
// Per the HTML spec, after 5 nesting levels
// setTimeout(fn, 0) gets at least 4 ms
let depth = 0;
function tick() {
  depth++;
  console.log('level ' + depth + ', t = ' + performance.now() + ' ms');
  if (depth < 8) setTimeout(tick, 0);
}
setTimeout(tick, 0);
```
