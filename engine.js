// Event loop simulator. Runs user code against fake runtime APIs and records
// a snapshot per step, so the UI can play/scrub back and forth.
// Works in the browser (window.EventLoopSim) and in Node (module.exports) for tests.
(function (root) {
  'use strict';

  const MAX_STEPS = 900;
  const STOP = { stop: true };
  const CRASH = { crash: true };

  /* ------------------------------------------------------------------ */
  /* 1. Source transform: tag API calls with line numbers, give named    */
  /*    functions a stack frame, turn async/await into generators.       */
  /* ------------------------------------------------------------------ */
  // shortcut: regex-based, so API names inside strings get rewritten too; fine for demo snippets.
  const P = '(^|[^\\w$.])';
  const TAGS = [
    [new RegExp(P + '(setTimeout|setInterval|setImmediate|queueMicrotask|requestAnimationFrame|fetch|blockFor)\\s*\\(', 'g'), (L) => (m, pre, n) => `${pre}__api.${n}(${L},`],
    [new RegExp(P + 'process\\.nextTick\\s*\\(', 'g'), (L) => (m, pre) => `${pre}__api.nextTick(${L},`],
    [new RegExp(P + 'console\\.(log|info|warn|error)\\s*\\(', 'g'), (L) => (m, pre) => `${pre}__api.log(${L},`],
    [new RegExp(P + 'fs\\.readFile\\s*\\(', 'g'), (L) => (m, pre) => `${pre}__api.readFile(${L},`],
    [new RegExp(P + 'crypto\\.pbkdf2\\s*\\(', 'g'), (L) => (m, pre) => `${pre}__api.pbkdf2(${L},`],
    [/\.(then|catch|finally)\s*\(/g, (L) => (m, n) => `.${n}_(${L},`],
  ];
  const API_NAMES = { log: 'console.log', nextTick: 'process.nextTick', readFile: 'fs.readFile', pbkdf2: 'crypto.pbkdf2' };

  function skipString(s, i, q) {
    for (i++; i < s.length; i++) {
      if (s[i] === '\\') i++;
      else if (s[i] === q) return i;
    }
    return i;
  }
  function skipTemplate(s, i) {
    for (i++; i < s.length; i++) {
      if (s[i] === '\\') i++;
      else if (s[i] === '`') return i;
      else if (s[i] === '$' && s[i + 1] === '{') i = matchBrace(s, i + 1);
    }
    return i;
  }
  function matchBrace(s, pos) {
    let depth = 0;
    for (let i = pos; i < s.length; i++) {
      const c = s[i];
      if (c === '"' || c === "'") i = skipString(s, i, c);
      else if (c === '`') i = skipTemplate(s, i);
      else if (c === '/' && s[i + 1] === '/') { i = s.indexOf('\n', i); if (i < 0) return -1; }
      else if (c === '/' && s[i + 1] === '*') { i = s.indexOf('*/', i) + 1; if (i <= 0) return -1; }
      else if (c === '{') depth++;
      else if (c === '}' && --depth === 0) return i;
    }
    return -1;
  }

  // Apply f only to code outside strings/comments; f gets (segment, startIndex).
  function mapCode(s, f) {
    let out = '', last = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      let end = -1;
      if (c === '"' || c === "'") end = skipString(s, i, c);
      else if (c === '`') end = skipTemplate(s, i);
      else if (c === '/' && s[i + 1] === '/') { end = s.indexOf('\n', i); end = end < 0 ? s.length - 1 : end - 1; }
      else if (c === '/' && s[i + 1] === '*') { end = s.indexOf('*/', i) + 1; if (end <= 0) end = s.length - 1; }
      if (end >= 0) { out += f(s.slice(last, i), last) + s.slice(i, end + 1); last = end + 1; i = end; }
    }
    return out + f(s.slice(last), last);
  }

  function transform(src) {
    let code = mapCode(src, (seg, start) => {
      const L = src.slice(0, start).split('\n').length;
      return seg.split('\n').map((ln, k) => {
        for (const [re, mk] of TAGS) ln = ln.replace(re, mk(L + k));
        return ln;
      }).join('\n');
    });

    const heads = [];
    const FN = /\b(async\s+)?function\s*([A-Za-z_$][\w$]*)?\s*\(([^()]*)\)\s*\{/g;
    const AARROW = /\basync\s*(\([^()]*\)|[A-Za-z_$][\w$]*)\s*=>\s*\{/g;
    let m;
    while ((m = FN.exec(code))) heads.push({ i: m.index, len: m[0].length, type: m[1] ? 'afn' : 'fn', name: m[2] || '', params: m[3] });
    while ((m = AARROW.exec(code))) heads.push({ i: m.index, len: m[0].length, type: 'aarrow', params: m[1] });
    // right-to-left so indexes of heads not yet processed stay valid; no newlines are added
    heads.sort((a, b) => b.i - a.i);
    for (const h of heads) {
      const open = h.i + h.len - 1;
      const close = matchBrace(code, open);
      if (close < 0) throw new SyntaxError('не найдена закрывающая скобка }');
      const L = code.slice(0, h.i).split('\n').length;
      const body = code.slice(open + 1, close);
      const label = JSON.stringify(h.name ? h.name + '()' : h.type === 'aarrow' ? 'async () => {…}' : 'function () {…}');
      let rep;
      if (h.type === 'fn') rep = `function ${h.name}(${h.params}){__enter(${label},${L});try{${body}}finally{__exit()}}`;
      else if (h.type === 'afn') rep = `function ${h.name}(${h.params}){__enter(${label},${L});try{return __async(function*(){${body}}.bind(this),${label},${L})}finally{__exit()}}`;
      else rep = `${h.params[0] === '(' ? h.params : '(' + h.params + ')'}=>__async(function*(){${body}}.bind(this),${label},${L})`;
      code = code.slice(0, h.i) + rep + code.slice(close + 1);
    }
    return mapCode(code, (seg) => seg.replace(/\bawait\b/g, 'yield'));
  }

  // Readable label for a callback, reversing the transform noise.
  function pretty(fn) {
    if (typeof fn !== 'function') return String(fn);
    if (fn.__label) return fn.__label;
    let s = String(fn);
    const named = /^function\s+([\w$]+)/.exec(s);
    if (named) return named[1] + '()';
    s = s.replace(/__api\.(\w+)\(\d+,\s*/g, (x, n) => (API_NAMES[n] || n) + '(')
      .replace(/\.(then|catch|finally)_\(\d+,\s*/g, '.$1(')
      .replace(/__enter\([^)]*\);try\{/g, '').replace(/\}finally\{__exit\(\)\}/g, '')
      .replace(/return __async\(function\*\(\)\{/g, '').replace(/__async\(function\*\(\)\{/g, 'async {')
      .replace(/\}\.bind\(this\),"[^"]*",\d+\)/g, '}')
      .replace(/\byield\b/g, 'await').replace(/,\)/g, ')').replace(/\s+/g, ' ').trim();
    return s.length > 46 ? s.slice(0, 45) + '…' : s;
  }
  const selfFramed = (fn) => typeof fn === 'function' && /^function[^{]*\{__enter\(/.test(String(fn));

  function fmt(v, top) {
    if (typeof v === 'string') return top ? v : JSON.stringify(v);
    if (typeof v === 'function') return `[Function ${v.name || 'anonymous'}]`;
    if (v instanceof Error) return `${v.name}: ${v.message}`;
    if (v instanceof SimPromiseRef.cls) return `Promise { <${v._state}> }`;
    if (v && typeof v === 'object') {
      try { return JSON.stringify(v); } catch (e) { return String(v); }
    }
    return String(v);
  }
  const SimPromiseRef = { cls: null };

  /* ------------------------------------------------------------------ */
  /* 2. Runtime                                                           */
  /* ------------------------------------------------------------------ */
  function createRuntime(mode) {
    const isNode = mode === 'node';
    const S = {
      clock: 0, stack: [], apis: [], console: [],
      tasks: [], micro: [], raf: [], rafDue: null, rendering: false, nesting: 0, // browser
      nextTick: [], promise: [], q: { timers: [], pending: [], poll: [], check: [], close: [] }, phase: null, iter: 0, // node
      pool: { size: 0, workers: [], waiting: [] }, env: {},
    };
    const trace = [];
    const cancelled = new Set();
    const unhandled = [];
    let seq = 0;
    const item = (label, extra) => Object.assign({ id: ++seq, label }, extra);
    const vis = (a) => a.map((x) => ({ id: x.id, label: x.label }));

    function snap(msg, kind, hl, force) {
      if (!force && trace.length >= MAX_STEPS) throw STOP;
      const top = S.stack[S.stack.length - 1];
      trace.push({
        msg, kind: kind || 'sync', hl: hl || null, clock: S.clock, line: top ? top.line : 0,
        stack: S.stack.map((f) => ({ id: f.id, label: f.label })),
        apis: S.apis.map((a) => ({ id: a.id, label: a.label, type: a.type, info: apiInfo(a) })),
        console: S.console.slice(),
        tasks: vis(S.tasks), micro: vis(S.micro), raf: vis(S.raf), rendering: S.rendering,
        nextTick: vis(S.nextTick), promise: vis(S.promise),
        q: { timers: vis(S.q.timers), pending: vis(S.q.pending), poll: vis(S.q.poll), check: vis(S.q.check), close: vis(S.q.close) },
        phase: S.phase, iter: S.iter,
        pool: { size: S.pool.size || 4, workers: S.pool.workers.map((w) => w && { id: w.id, label: w.label, info: `${Math.max(0, w.done - S.clock)} мс` }), waiting: vis(S.pool.waiting) },
      });
    }
    function apiInfo(a) {
      const left = Math.max(0, a.due - S.clock);
      if (a.type === 'timer') return left ? `ещё ${left} мс` : 'истёк';
      if (a.type === 'fetch') return `сеть: ещё ${left} мс`;
      if (a.type === 'net') return `соединение… ${left} мс`;
      return '';
    }

    /* stack frames */
    function push(label, line) { S.stack.push({ id: ++seq, label, line: line || curLine() }); }
    function pop() { S.stack.pop(); }
    function curLine() { return S.stack.length ? S.stack[S.stack.length - 1].line : 0; }
    function at(line) { if (line && S.stack.length) S.stack[S.stack.length - 1].line = line; }
    let pendingEnterMsg = null;
    function enter(label, line) {
      push(label, line);
      const m = pendingEnterMsg; pendingEnterMsg = null;
      snap(m ? m.msg : `Вызов ${label} → новый кадр на вершине стека`, m ? m.kind : 'sync', m ? m.hl : 'stack');
    }
    function exit() {
      const f = S.stack[S.stack.length - 1];
      pop();
      snap(`${f ? f.label : 'функция'} вернула управление → кадр снят со стека${S.stack.length ? '' : '. Стек пуст'}`, 'sync', 'stack');
    }
    // Run a callback that came from a queue.
    function run(job, msg, kind, hl) {
      const fn = job.handler || job.fn;
      const depth = S.stack.length;
      const own = selfFramed(fn);
      if (own) pendingEnterMsg = { msg, kind, hl };
      else { push(job.label, job.line); snap(msg, kind, hl); }
      try {
        job.fn.apply(null, job.args || []);
      } catch (e) {
        if (e === STOP || e === CRASH) throw e;
        pendingEnterMsg = null;
        S.stack.length = depth;
        uncaught(e);
        return;
      }
      pendingEnterMsg = null;
      if (!own) {
        pop();
        snap(`«${job.label}» выполнен → кадр снят${S.stack.length ? '' : ', стек пуст'}`, kind, 'stack');
      }
    }
    function uncaught(e, inPromise) {
      const text = `Uncaught ${inPromise ? '(in promise) ' : ''}${fmt(e)}`;
      S.console.push({ text, type: 'error' });
      if (isNode) {
        snap(`Необработанная ошибка: ${fmt(e)}. В Node.js это роняет процесс (exit code 1)`, 'error', 'console', true);
        throw CRASH;
      }
      snap(`Необработанная ошибка: ${fmt(e)}. Браузер пишет её в консоль, а цикл событий продолжает работу`, 'error', 'console');
    }

    /* microtasks */
    function enqueueMicro(job) {
      if (!isNode) S.micro.push(job);
      else if (job.tick) S.nextTick.push(job);
      else S.promise.push(job);
    }
    function checkUnhandled() {
      while (unhandled.length) {
        const p = unhandled.shift();
        if (!p._handled) uncaught(p._value, true);
      }
    }
    function drain() {
      if (!isNode) {
        if (S.micro.length) {
          snap('Стек пуст → Event Loop выполняет ВСЕ микрозадачи, пока очередь не опустеет (даже добавленные по ходу)', 'micro', 'micro');
          while (S.micro.length) { const j = S.micro.shift(); run(j, `Микрозадача «${j.label}» → на стек`, 'micro', 'micro'); }
        }
        checkUnhandled();
        return;
      }
      if (!S.nextTick.length && !S.promise.length) return checkUnhandled();
      snap('Колбэк закончился → Node опустошает микрозадачи: сначала ВСЯ очередь process.nextTick, затем ВСЯ очередь промисов', 'micro', 'nextTick');
      do {
        while (S.nextTick.length) { const j = S.nextTick.shift(); run(j, `process.nextTick: «${j.label}» → на стек (у nextTick наивысший приоритет)`, 'micro', 'nextTick'); }
        while (S.promise.length) { const j = S.promise.shift(); run(j, `Микрозадача промиса: «${j.label}» → на стек`, 'micro', 'promise'); }
      } while (S.nextTick.length);
      checkUnhandled();
    }

    /* Promise implementation that uses the simulated microtask queue */
    class SimPromise {
      constructor(executor) {
        if (typeof executor !== 'function') throw new TypeError('Promise resolver is not a function');
        this._state = 'pending'; this._value = undefined; this._reactions = []; this._locked = false; this._handled = false;
        let done = false;
        const res = (v) => { if (!done) { done = true; resolveP(this, v); } };
        const rej = (e) => { if (!done) { done = true; settle(this, 'rejected', e); } };
        res.__label = 'resolve'; rej.__label = 'reject';
        try { executor(res, rej); } catch (e) { if (e === STOP || e === CRASH) throw e; rej(e); }
      }
      _then(onF, onR, label, line) {
        const derived = new SimPromise(() => {});
        const r = { onF: typeof onF === 'function' ? onF : null, onR: typeof onR === 'function' ? onR : null, derived, label, line };
        this._handled = true;
        if (this._state === 'pending') this._reactions.push(r);
        else queueReaction(r, this._state, this._value);
        return derived;
      }
      then(onF, onR) { return this._then(onF, onR, 'then: ' + pretty(onF), curLine()); }
      catch(onR) { return this._then(undefined, onR, 'catch: ' + pretty(onR), curLine()); }
      finally(f) { return this.finally_(null, f); }
      then_(line, onF, onR) { return userThen(this, line, 'then', onF, onR); }
      catch_(line, onR) { return userThen(this, line, 'catch', undefined, onR); }
      finally_(line, f) {
        const lbl = 'finally: ' + pretty(f);
        return userThen(this, line, 'finally',
          (v) => SimPromise.resolve(f()).then(() => v),
          (e) => SimPromise.resolve(f()).then(() => { throw e; }), lbl);
      }
      static resolve(v) { return v instanceof SimPromise ? v : new SimPromise((r) => r(v)); }
      static reject(e) { return new SimPromise((r, j) => j(e)); }
      static all(list) {
        return new SimPromise((res, rej) => {
          const arr = Array.from(list); const out = []; let left = arr.length;
          if (!left) res(out);
          arr.forEach((x, i) => SimPromise.resolve(x)._then((v) => { out[i] = v; if (--left === 0) res(out); }, rej, 'Promise.all: элемент готов', curLine()));
        });
      }
      static race(list) {
        return new SimPromise((res, rej) => Array.from(list).forEach((x) => SimPromise.resolve(x)._then(res, rej, 'Promise.race', curLine())));
      }
    }
    SimPromiseRef.cls = SimPromise;
    function userThen(p, line, name, onF, onR, lbl) {
      at(line);
      const h = name === 'catch' ? onR : onF;
      const label = lbl || `${name}: ${h ? pretty(h) : '(без обработчика)'}`;
      push(lbl ? `.${lbl.replace(': ', '(')})` : `.${name}(${h ? pretty(h) : ''})`, line);
      const d = p._then(onF, onR, label, line);
      snap(p._state === 'pending'
        ? `.${name}() регистрирует обработчик. Промис ещё pending — обработчик ждёт, в очередь пока ничего не попадает`
        : `.${name}() на уже ${p._state === 'fulfilled' ? 'выполненном' : 'отклонённом'} промисе → обработчик сразу ставится в очередь микрозадач`,
      'micro', isNode ? 'promise' : 'micro');
      pop();
      return d;
    }
    function settle(p, state, value) {
      if (p._state !== 'pending') return;
      p._state = state; p._value = value;
      const rs = p._reactions; p._reactions = [];
      rs.forEach((r) => queueReaction(r, state, value));
      if (state === 'rejected' && !p._handled) unhandled.push(p);
      if (rs.length) snap(`Промис ${state === 'fulfilled' ? 'выполнен (fulfilled)' : 'отклонён (rejected)'} → ${rs.length} обработчик(ов) уходят в очередь микрозадач`, 'micro', isNode ? 'promise' : 'micro');
    }
    function resolveP(p, x) {
      if (p._state !== 'pending' || p._locked) return;
      if (x === p) return settle(p, 'rejected', new TypeError('Chaining cycle detected for promise'));
      if (x !== null && (typeof x === 'object' || typeof x === 'function')) {
        let then;
        try { then = x.then; } catch (e) { return settle(p, 'rejected', e); }
        if (typeof then === 'function') {
          p._locked = true;
          enqueueMicro(item('resolve(thenable) — лишний тик', {
            line: curLine(),
            fn: () => {
              let called = false;
              try {
                then.call(x, (v) => { if (!called) { called = true; p._locked = false; resolveP(p, v); } },
                  (e) => { if (!called) { called = true; settle(p, 'rejected', e); } });
              } catch (e) { if (e === STOP || e === CRASH) throw e; if (!called) settle(p, 'rejected', e); }
            },
          }));
          return snap('Промис разрешён другим промисом (thenable) → спецификация добавляет лишнюю микрозадачу, чтобы «распаковать» его', 'micro', isNode ? 'promise' : 'micro');
        }
      }
      settle(p, 'fulfilled', x);
    }
    function queueReaction(r, state, value) {
      const handler = state === 'fulfilled' ? r.onF : r.onR;
      enqueueMicro(item(handler ? r.label : `${r.label} (пробрасывает ${state === 'fulfilled' ? 'значение' : 'ошибку'})`, {
        line: r.line, handler,
        fn: () => {
          if (!handler) return state === 'fulfilled' ? resolveP(r.derived, value) : settle(r.derived, 'rejected', value);
          let res;
          try { res = handler(value); } catch (e) { if (e === STOP || e === CRASH) throw e; return settle(r.derived, 'rejected', e); }
          resolveP(r.derived, res);
        },
      }));
    }

    // async function body runs as a generator; each await = a promise reaction
    function asyncRun(genFn, label, line) {
      const outer = new SimPromise(() => {});
      const gen = genFn();
      const step = (method, arg) => {
        let r;
        try { r = gen[method](arg); } catch (e) { if (e === STOP || e === CRASH) throw e; return settle(outer, 'rejected', e); }
        if (r.done) return resolveP(outer, r.value);
        const p = SimPromise.resolve(r.value);
        p._then((v) => step('next', v), (e) => step('throw', e), `${label}: продолжение после await`, curLine());
        snap(`await → ${label} ставится на паузу и уходит со стека. Её продолжение станет микрозадачей, когда ожидаемое значение будет готово`, 'micro', isNode ? 'promise' : 'micro');
      };
      step('next');
      return outer;
    }

    /* timers & other async sources */
    function addTimer(line, fn, delay, args, repeat) {
      if (typeof fn !== 'function') throw new TypeError('The "callback" argument must be of type function');
      at(line);
      let d = Math.trunc(Number(delay)) || 0;
      let nesting = 0;
      if (isNode) { if (!(d >= 1 && d <= 2147483647)) d = 1; }
      else {
        if (d < 0) d = 0;
        if (S.nesting > 5 && d < 4) d = 4; // HTML spec clamp for deeply nested timers
        nesting = S.nesting + 1;
      }
      const name = repeat ? 'setInterval' : 'setTimeout';
      const t = item(`${name}: ${pretty(fn)}`, { type: 'timer', fn, args, line, delay: d, due: S.clock + d, repeat, nesting });
      S.apis.push(t);
      push(`${name}(${pretty(fn)}, ${delay === undefined ? '' : delay})`, line);
      const why = isNode
        ? `${name}: таймер зарегистрирован в libuv на ${d} мс${Number(delay) === d ? '' : ` (Node превращает ${delay === undefined ? 'пустую задержку' : delay} в ${d} мс)`}. Колбэк выполнится в фазе timers, не раньше чем через ${d} мс`
        : `${name}: браузер запускает таймер в Web APIs на ${d} мс${Number(delay || 0) !== d ? ` (вложенность > 5 → минимум 4 мс)` : ''}. Это минимальная задержка: потом колбэк лишь встанет в очередь задач`;
      snap(why, 'macro', 'apis');
      pop();
      return t.id;
    }
    function clearTimer(id) {
      if (id && typeof id === 'object') id = id.id;
      cancelled.add(id);
      const rm = (a) => { const i = a.findIndex((x) => x.id === id); if (i >= 0) a.splice(i, 1); };
      rm(S.apis); rm(S.tasks); rm(S.q.timers); rm(S.q.check);
    }
    function fetchSim(line, url) {
      at(line);
      let resolve;
      const p = new SimPromise((r) => { resolve = r; });
      const response = { ok: true, status: 200, url, json: () => SimPromise.resolve({ id: 1, url }), text: () => SimPromise.resolve('ok') };
      const op = item(`fetch ${url}`, { type: 'fetch', line, due: S.clock + 30, done: () => resolve(response) });
      S.apis.push(op);
      push(`fetch(${fmt(url)})`, line);
      snap(`fetch: запрос уходит в сеть (${isNode ? 'libuv/undici' : 'Web APIs'}), ~30 мс. Сразу возвращается промис в состоянии pending`, 'io', 'apis');
      pop();
      return p;
    }
    function poolSubmit(line, label, dur, cb, args) {
      at(line);
      if (!S.pool.size) { // libuv reads UV_THREADPOOL_SIZE once, at first use
        S.pool.size = Math.min(1024, Math.max(1, parseInt(S.env.UV_THREADPOOL_SIZE, 10) || 4));
        S.pool.workers = new Array(S.pool.size).fill(null);
      }
      const job = item(label, { dur, cb: item(label.replace(/^(\S+).*/, '$1 колбэк: ') + pretty(cb), { fn: cb, args, line }) });
      const free = S.pool.workers.indexOf(null);
      if (free >= 0) { job.done = S.clock + dur; S.pool.workers[free] = job; }
      else S.pool.waiting.push(job);
      push(label, line);
      snap(free >= 0
        ? `${label}: работа уходит в пул потоков libuv (поток ${free + 1} из ${S.pool.size}), ~${dur} мс. JS-поток не ждёт`
        : `${label}: все ${S.pool.size} потока заняты → задача ждёт свободный поток (UV_THREADPOOL_SIZE)`, 'io', 'pool');
      pop();
    }

    function events() {
      const ev = [];
      for (const a of S.apis) ev.push({ time: a.due, id: a.id, a });
      S.pool.workers.forEach((w, i) => w && ev.push({ time: w.done, id: w.id, w, i }));
      return ev.sort((x, y) => x.time - y.time || x.id - y.id);
    }
    function nextEventTime() { const e = events()[0]; return e ? e.time : null; }
    function fire(e) {
      if (e.w) { // threadpool job done
        S.pool.workers[e.i] = null;
        const next = S.pool.waiting.shift();
        if (next) { next.done = S.clock + next.dur; S.pool.workers[e.i] = next; }
        S.q.poll.push(e.w.cb);
        return snap(`Поток пула закончил «${e.w.label}» → колбэк в очередь фазы poll${next ? `; освободившийся поток берёт «${next.label}»` : ''}`, 'io', 'poll');
      }
      const a = e.a;
      S.apis.splice(S.apis.indexOf(a), 1);
      if (a.type === 'timer') {
        const target = isNode ? S.q.timers : S.tasks;
        target.push(a);
        return snap(isNode ? `Таймер ${a.delay} мс истёк → колбэк ждёт в очереди фазы timers` : `Таймер ${a.delay} мс истёк → Web APIs кладут колбэк в очередь задач (macrotask)`, 'macro', isNode ? 'timers' : 'tasks');
      }
      if (a.type === 'fetch') {
        const job = item(`ответ fetch ${a.label.slice(6)}`, { fn: a.done, line: a.line });
        (isNode ? S.q.poll : S.tasks).push(job);
        return snap(`Ответ сети получен → задача «разрешить промис fetch» в ${isNode ? 'очередь poll' : 'очередь задач'}`, 'io', isNode ? 'poll' : 'tasks');
      }
      if (a.type === 'net') {
        a.fail();
        return snap('Соединение отклонено (ECONNREFUSED) → колбэк ошибки откладывается в фазу pending callbacks', 'io', 'pending');
      }
    }
    function advanceTo(t) {
      for (;;) {
        const e = events()[0];
        if (!e || e.time > t) break;
        S.clock = Math.max(S.clock, e.time);
        fire(e);
      }
      S.clock = Math.max(S.clock, t);
    }

    /* net (for pending / close phases) */
    function netConnect(port) {
      const handlers = { error: [], close: [], connect: [] };
      let closed = false;
      const sock = {
        on(ev, cb) { (handlers[ev] = handlers[ev] || []).push(cb); return sock; },
        once(ev, cb) { return sock.on(ev, cb); },
        destroy() { closeSock(); return sock; },
        end() { closeSock(); return sock; },
      };
      function closeSock() {
        if (closed) return; closed = true;
        const i = S.apis.indexOf(op); if (i >= 0) S.apis.splice(i, 1);
        handlers.close.forEach((cb) => S.q.close.push(item(`'close': ${pretty(cb)}`, { fn: cb, line: curLine() })));
        snap(`Сокет закрывается → обработчики 'close' попадут в фазу close callbacks`, 'io', 'close');
      }
      const op = item(`net.connect(${port})`, {
        type: 'net', due: S.clock + 2, line: curLine(),
        fail() {
          const err = Object.assign(new Error(`connect ECONNREFUSED 127.0.0.1:${port}`), { code: 'ECONNREFUSED' });
          handlers.error.forEach((cb) => S.q.pending.push(item(`'error': ${pretty(cb)}`, { fn: cb, args: [err], line: op.line })));
          closed = true;
          handlers.close.forEach((cb) => S.q.close.push(item(`'close': ${pretty(cb)}`, { fn: cb, line: op.line })));
        },
      });
      S.apis.push(op);
      push(`net.connect(${port})`, curLine());
      snap(`net.connect: ОС начинает TCP-соединение (неблокирующий сокет, без пула потоков)`, 'io', 'apis');
      pop();
      return sock;
    }

    /* public API object used by transformed code */
    const browserOnly = (n) => () => { throw new ReferenceError(`${n} is not defined (в Node.js нет ${n})`); };
    const nodeOnly = (n) => () => { throw new ReferenceError(`${n} is not defined (это API Node.js, в браузере его нет)`); };
    const api = {
      log(line, ...args) {
        at(line);
        const text = args.map((a) => fmt(a, true)).join(' ');
        push(`console.log(${args.map((a) => fmt(a)).join(', ')})`.replace(/^(.{50}).+$/, '$1…)'), line);
        S.console.push({ text, type: 'log' });
        snap(`console.log выполняется синхронно → в консоли «${text}»`, 'sync', 'console');
        pop();
      },
      setTimeout: (line, fn, d, ...a) => addTimer(line, fn, d, a, false),
      setInterval: (line, fn, d, ...a) => addTimer(line, fn, d, a, true),
      queueMicrotask(line, fn) {
        at(line);
        enqueueMicro(item(`queueMicrotask: ${pretty(fn)}`, { fn, line }));
        push(`queueMicrotask(${pretty(fn)})`, line);
        snap('queueMicrotask → колбэк сразу в очередь микрозадач (туда же, где промисы)', 'micro', isNode ? 'promise' : 'micro');
        pop();
      },
      setImmediate: isNode ? (line, fn, ...args) => {
        at(line);
        const im = item(`setImmediate: ${pretty(fn)}`, { fn, args, line });
        S.q.check.push(im);
        push(`setImmediate(${pretty(fn)})`, line);
        snap(S.phase === 'check'
          ? 'setImmediate внутри фазы check → колбэк попадёт в check СЛЕДУЮЩЕЙ итерации (поэтому рекурсия через setImmediate не блокирует цикл)'
          : 'setImmediate → колбэк в очередь фазы check (выполнится сразу после фазы poll)', 'macro', 'check');
        pop();
        return im.id;
      } : browserOnly('setImmediate'),
      nextTick: isNode ? (line, fn, ...args) => {
        at(line);
        S.nextTick.push(item(`nextTick: ${pretty(fn)}`, { fn, args, line, tick: true }));
        push(`process.nextTick(${pretty(fn)})`, line);
        snap('process.nextTick → очередь nextTick. Выполнится, как только закончится текущий колбэк, РАНЬШЕ промисов', 'micro', 'nextTick');
        pop();
      } : nodeOnly('process'),
      requestAnimationFrame: isNode ? browserOnly('requestAnimationFrame') : (line, fn) => {
        at(line);
        const r = item(`rAF: ${pretty(fn)}`, { fn, line, args: [S.clock] });
        S.raf.push(r);
        if (S.rafDue === null) S.rafDue = Math.floor(S.clock / 16) * 16 + 16;
        push(`requestAnimationFrame(${pretty(fn)})`, line);
        snap(`requestAnimationFrame → колбэк выполнится перед следующей отрисовкой кадра (~каждые 16 мс, ближайший кадр t=${S.rafDue} мс)`, 'render', 'raf');
        pop();
        return r.id;
      },
      fetch: (line, url) => fetchSim(line, url),
      readFile: isNode ? (line, path, opts, cb) => {
        if (typeof opts === 'function') cb = opts;
        poolSubmit(line, `fs.readFile(${fmt(path)})`, 3, cb, [null, `<содержимое ${path}>`]);
      } : browserOnly('fs'),
      pbkdf2: isNode ? (line, pass, salt, iter, len, digest, cb) => poolSubmit(line, `crypto.pbkdf2(#${++S.hashN || (S.hashN = 1)})`, 40, cb, [null, 'derivedKey']) : browserOnly('crypto'),
      blockFor(line, ms) {
        at(line);
        push(`blockFor(${ms})`, line);
        snap(`Тяжёлая синхронная работа на ${ms} мс. Стек занят → event loop заблокирован, ни один колбэк не может выполниться`, 'sync', 'stack');
        advanceTo(S.clock + ms);
        snap(`Прошло ${ms} мс, работа закончена. Всё, что «созрело» за это время, ждёт в очередях`, 'sync', 'stack');
        pop();
      },
    };
    const curApi = (n) => (...a) => api[n](curLine(), ...a);

    const globals = {
      __api: api, __enter: enter, __exit: exit, __async: asyncRun,
      Promise: SimPromise,
      setTimeout: curApi('setTimeout'), setInterval: curApi('setInterval'),
      clearTimeout: clearTimer, clearInterval: clearTimer, clearImmediate: clearTimer,
      setImmediate: curApi('setImmediate'), queueMicrotask: curApi('queueMicrotask'),
      requestAnimationFrame: curApi('requestAnimationFrame'), fetch: curApi('fetch'), blockFor: curApi('blockFor'),
      console: { log: curApi('log'), info: curApi('log'), warn: curApi('log'), error: curApi('log') },
      performance: { now: () => S.clock },
      process: isNode ? { nextTick: curApi('nextTick'), env: S.env, platform: 'linux' } : undefined,
      __filename: isNode ? '/app/index.js' : undefined,
      require: isNode ? (name) => {
        const mods = {
          fs: { readFile: curApi('readFile'), promises: { readFile: (p) => new SimPromise((r, j) => api.readFile(curLine(), p, (e, d) => (e ? j(e) : r(d)))) } },
          crypto: { pbkdf2: curApi('pbkdf2') },
          net: { connect: netConnect, createConnection: netConnect },
        };
        const m = mods[String(name).replace(/^node:/, '')];
        if (!m) throw new Error(`Cannot find module '${name}' (в симуляторе есть: fs, crypto, net)`);
        return m;
      } : undefined,
    };

    /* event loops */
    function loopBrowser() {
      for (;;) {
        if (S.tasks.length) {
          const t = S.tasks.shift();
          S.nesting = t.nesting || 0;
          run(t, `Стек пуст, микрозадач нет → Event Loop берёт ОДНУ задачу из очереди задач: «${t.label}»`, 'macro', 'tasks');
          S.nesting = 0;
          if (t.repeat && !cancelled.has(t.id)) { t.due = S.clock + Math.max(t.delay, 1); S.apis.push(t); }
          drain();
          if (S.raf.length && S.clock >= S.rafDue) render();
          continue;
        }
        const next = nextEventTime();
        if (S.raf.length && (next === null || S.rafDue <= next)) { advanceTo(S.rafDue); render(); continue; }
        if (next === null) break;
        if (next > S.clock) snap(`Очереди пусты, стек пуст. Event Loop простаивает до t=${next} мс`, 'idle', 'apis');
        advanceTo(next);
      }
      snap('Готово: стек пуст, Web APIs и все очереди пусты', 'done', null, true);
    }
    function render() {
      S.rendering = true;
      snap(`Пора рисовать кадр (t=${S.clock} мс). Перед отрисовкой выполняются ВСЕ колбэки requestAnimationFrame, накопленные к этому моменту`, 'render', 'raf');
      const list = S.raf.splice(0);
      for (const r of list) { r.args = [S.clock]; run(r, `rAF-колбэк «${r.label}» → на стек`, 'render', 'raf'); drain(); }
      snap('Style → Layout → Paint: браузер перерисовывает страницу. Пока стек занят, этот шаг невозможен — поэтому долгий JS «замораживает» интерфейс', 'render', 'raf');
      S.rendering = false;
      S.rafDue = S.raf.length ? Math.floor(S.clock / 16) * 16 + 16 : null;
    }

    const PHASE_INFO = {
      timers: 'колбэки setTimeout/setInterval, чьё время истекло',
      pending: 'отложенные системные колбэки (например, ошибки TCP вроде ECONNREFUSED)',
      poll: 'колбэки ввода-вывода (fs, сеть). Если делать нечего — loop ждёт здесь',
      check: 'колбэки setImmediate',
      close: "обработчики событий 'close' (socket.on('close'))",
    };
    function enterPhase(name) {
      S.phase = name;
      const q = S.q[name];
      snap(`Итерация ${S.iter}, фаза ${name}: ${PHASE_INFO[name]}. ${q.length ? `В очереди: ${q.length}` : 'Очередь пуста → переходим дальше'}`, 'phase', name);
    }
    function runPhase(name, items) {
      for (const job of items) {
        if (cancelled.has(job.id)) continue;
        run(job, `Фаза ${name}: «${job.label}» → на стек`, 'macro', name);
        if (job.repeat && !cancelled.has(job.id)) { job.due = S.clock + job.delay; S.apis.push(job); }
        drain();
      }
    }
    const busy = () => S.apis.length || S.pool.workers.some(Boolean) || S.pool.waiting.length || Object.values(S.q).some((q) => q.length);
    function loopNode() {
      while (busy()) {
        S.iter++;
        if (S.iter > 1) advanceTo(S.clock + 1); // shortcut: ~1 ms per loop iteration of virtual time
        enterPhase('timers');
        while (S.q.timers.length) runPhase('timers', [S.q.timers.shift()]);
        enterPhase('pending');
        runPhase('pending', S.q.pending.splice(0));
        enterPhase('poll');
        advanceTo(S.clock); // pick up I/O that already finished
        runPhase('poll', S.q.poll.splice(0));
        if (!S.q.check.length && !S.q.close.length) {
          const evs = events();
          const firstIo = evs.find((e) => !(e.a && e.a.type === 'timer'));
          const firstTimer = evs.find((e) => e.a && e.a.type === 'timer');
          if (firstIo && (!firstTimer || firstIo.time <= firstTimer.time)) {
            snap(`poll: колбэков нет и setImmediate не ждут → loop блокируется в poll и ждёт завершения I/O (до t=${firstIo.time} мс)`, 'idle', 'poll');
            advanceTo(firstIo.time);
            runPhase('poll', S.q.poll.splice(0));
          } else if (firstTimer) {
            snap(`poll: делать нечего → ждём здесь до ближайшего таймера (t=${firstTimer.time} мс), потом идём по кругу в timers`, 'idle', 'poll');
            advanceTo(firstTimer.time);
          }
        }
        enterPhase('check');
        runPhase('check', S.q.check.splice(0));
        enterPhase('close');
        runPhase('close', S.q.close.splice(0));
      }
      S.phase = null;
      snap('Нет активных таймеров, I/O и колбэков → event loop останавливается, процесс Node.js завершается', 'done', null, true);
    }

    function start(compiled) {
      try {
        S.phase = isNode ? 'main' : null;
        push(isNode ? 'main (модуль)' : 'script (глобальный код)', 1);
        snap(isNode
          ? 'Node.js запускает модуль: весь синхронный код выполняется на стеке ДО старта event loop'
          : 'Браузер запускает скрипт: глобальный код — первая задача (macrotask) на стеке', 'sync', 'stack');
        try {
          compiled(...Object.values(globals));
        } catch (e) {
          if (e === STOP || e === CRASH) throw e;
          S.stack.length = 1;
          pop();
          uncaught(e);
        }
        if (S.stack.length) { pop(); snap('Синхронный код закончился → стек пуст', 'sync', 'stack'); }
        drain();
        if (isNode) {
          snap('Стартует event loop. Порядок фаз: timers → pending → (idle/prepare) → poll → check → close', 'phase', 'timers');
          loopNode();
        } else loopBrowser();
      } catch (e) {
        if (e === STOP) {
          snap(`Остановлено после ${MAX_STEPS} шагов: код не даёт циклу событий двигаться дальше (бесконечные микрозадачи/nextTick = «голодание» event loop). Реальная вкладка/процесс здесь бы зависли`, 'error', null, true);
        } else if (e !== CRASH) throw e;
      }
    }

    return { start, trace, globals };
  }

  function simulate(src, mode) {
    const rt = createRuntime(mode);
    let compiled;
    try {
      compiled = new Function(...Object.keys(rt.globals), '"use strict";\n' + transform(src));
    } catch (e) {
      return { trace: [], error: 'Ошибка в коде: ' + e.message };
    }
    rt.start(compiled);
    return { trace: rt.trace };
  }

  const out = { simulate, transform, MAX_STEPS };
  if (typeof module !== 'undefined' && module.exports) module.exports = out;
  else root.EventLoopSim = out;
})(this);
