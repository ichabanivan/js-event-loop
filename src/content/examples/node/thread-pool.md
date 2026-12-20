---
title: 'The libuv thread pool (4 threads)'
slug: thread-pool
order: 7
group: io
realNodeCheck: false
summary: 'Five pbkdf2 calls share a 4-thread pool, so the fifth waits for a free thread and finishes later.'
---

```js
// fs, crypto, dns.lookup and zlib use the libuv thread pool.
// It has 4 threads by default (1024 max).
// Try uncommenting the line below:
// process.env.UV_THREADPOOL_SIZE = 5;
const crypto = require('crypto');

for (let i = 1; i <= 5; i++) {
  crypto.pbkdf2('secret', 'salt', 100000, 64, 'sha512', () => {
    console.log('hash ' + i + ': ' + performance.now() + ' ms');
  });
}
```
