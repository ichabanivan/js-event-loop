// Engine tests. Run: node --test tests/
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { messages } from '../src/data/messages.ts';
import { DEFAULT_TIMINGS, simulate } from '../src/lib/engine/index.ts';
import { transform } from '../src/lib/engine/transform.ts';
import { pseudocode, pseudocodeLines } from '../src/lib/pseudocode.ts';
import type { Mode, Snapshot } from '../src/lib/engine/types.ts';

const ROOT = new URL('../src/content/examples/', import.meta.url);
const PRELUDE = 'const blockFor = (ms) => { const e = Date.now() + ms; while (Date.now() < e); };\n';
const STARVATION = ['microtask-starvation', 'book-nexttick-starvation'];

interface Example {
  mode: Mode;
  slug: string;
  realNodeCheck: boolean;
  expected?: string[];
  code: string;
}

// shortcut: parses only the frontmatter fields the tests use (plain or quoted one-line YAML strings).
function parseExample(mode: Mode, text: string): Example {
  const [, fm = '', body = ''] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text) ?? [];
  const code = /```js\n([\s\S]*?)\n```/.exec(body)?.[1];
  assert.ok(code, 'example body must contain a ```js block');
  const unquote = (raw: string) => {
    const s = raw.trim();
    if (s.startsWith('"')) return String(JSON.parse(s));
    return s.startsWith("'") ? s.slice(1, -1).replaceAll("''", "'") : s;
  };
  const ex: Example = {
    mode,
    slug: unquote(/^slug:(.*)$/m.exec(fm)?.[1] ?? ''),
    realNodeCheck: /^realNodeCheck:\s*true\s*$/m.test(fm),
    code,
  };
  const exp = /^expected:(.*)$/m.exec(fm);
  if (exp) {
    if (exp[1]?.trim() === '[]') ex.expected = [];
    else ex.expected = [...fm.slice(exp.index).matchAll(/^\s+-\s+(.*)$/gm)].map((m) => unquote(m[1] ?? ''));
  }
  return ex;
}

const examples: Example[] = (['browser', 'node'] as const).flatMap((mode) =>
  readdirSync(new URL(mode + '/', ROOT))
    .filter((f) => f.endsWith('.md'))
    .map((f) => parseExample(mode, readFileSync(new URL(`${mode}/${f}`, ROOT), 'utf8'))),
);

function run(code: string, mode: Mode): Snapshot[] {
  const r = simulate(code, mode);
  assert.ok(r.ok, r.ok ? '' : r.error);
  return [...r.trace];
}
const lastConsole = (trace: Snapshot[]) => (trace.at(-1)?.console ?? []).map((c) => c.text);

const tmp = mkdtempSync(join(tmpdir(), 'el-'));
function realNode(code: string): string[] {
  const file = join(tmp, `ex-${Math.random().toString(36).slice(2)}.cjs`);
  writeFileSync(file, PRELUDE + code);
  return execFileSync(process.execPath, [file], { encoding: 'utf8' }).trim().split('\n').filter(Boolean);
}

const REAL_NODE_ATTEMPTS = 3;

describe('examples', () => {
  test('example files were found', () => {
    assert.ok(examples.length > 20);
    for (const slug of STARVATION)
      assert.ok(
        examples.some((e) => e.slug === slug),
        slug,
      );
  });
  for (const ex of examples) {
    test(`${ex.mode}/${ex.slug}`, () => {
      const trace = run(ex.code, ex.mode);
      const out = lastConsole(trace);
      if (ex.expected) assert.deepEqual(out, ex.expected, 'simulator vs expected');
      if (ex.realNodeCheck) {
        // Real Node orders an fs callback against setImmediate by how fast the disk answers, so under heavy
        // machine load one run can differ. Accept the simulator if real Node agrees in any of a few runs.
        let real: string[] = [];
        for (let i = 0; i < REAL_NODE_ATTEMPTS && JSON.stringify(real) !== JSON.stringify(out); i++)
          real = realNode(ex.code);
        assert.deepEqual(out, real, 'simulator vs real Node');
      }
      if (STARVATION.includes(ex.slug)) {
        assert.equal(trace.length, DEFAULT_TIMINGS.maxSteps + 1);
        assert.equal(trace.at(-1)?.msg, messages.stop.stepLimit(DEFAULT_TIMINGS.maxSteps));
      } else assert.equal(trace.at(-1)?.kind, 'done');
    });
  }
});

describe('transform', () => {
  test('await inside strings and comments is untouched', () => {
    const out = transform(
      'async function f() { const s = "await me"; // await\n await 1; return `await ${s}`; }',
    );
    assert.match(out, /"await me"/);
    assert.match(out, /\/\/ await\n/);
    assert.match(out, /`await \$\{s\}`/);
    assert.match(out, /yield 1/);
  });

  test('async arrow functions run as async', () => {
    const trace = run(
      "const f = async (x) => { await null; console.log('after', x); };\nf(1); console.log('sync');",
      'browser',
    );
    assert.deepEqual(lastConsole(trace), ['sync', 'after 1']);
    const bare = run("const g = async x => { await x; console.log(x); };\ng('bare');", 'browser');
    assert.deepEqual(lastConsole(bare), ['bare']);
  });

  test('named functions get their own stack frame', () => {
    const trace = run(
      'function outer() { inner(); }\nfunction inner() { console.log(1); }\nouter();',
      'browser',
    );
    const deepest = trace.find((s) => s.stack.some((f) => f.label === 'inner()'));
    assert.deepEqual(
      deepest?.stack.map((f) => f.label),
      [messages.frames.mainFrame.browser, 'outer()', 'inner()'],
    );
  });

  test('template literals with braces inside function bodies', () => {
    const code = "function f(o) { return `{ ${o.a} } ${'}'} ${ { b: 2 }.b }`; }\nconsole.log(f({ a: 1 }));";
    assert.deepEqual(lastConsole(run(code, 'browser')), ['{ 1 } } 2']);
  });
});

describe('snapshots', () => {
  test('frames from queued jobs carry sourceId; timer ids stay stable from apis to the task queue', () => {
    const trace = run("setTimeout(() => console.log('t'), 0);", 'browser');
    const id = trace.find((s) => s.apis.length)?.apis[0]?.id;
    assert.ok(id !== undefined);
    assert.ok(trace.some((s) => s.tasks.some((t) => t.id === id)));
    assert.ok(trace.some((s) => s.stack.some((f) => f.sourceId === id)));
  });

  test('a thread pool callback keeps the worker job id in the poll queue', () => {
    const trace = run("require('fs').readFile('x', () => {});", 'node');
    const id = trace.find((s) => s.pool.workers.some(Boolean))?.pool.workers.find(Boolean)?.id;
    assert.ok(id !== undefined);
    assert.ok(trace.some((s) => s.q.poll.some((t) => t.id === id)));
  });
});

describe('bug fixes', () => {
  test('(a) ECONNREFUSED: error handlers run before close handlers', () => {
    const code =
      "const s = require('net').connect(1);\ns.on('error', () => console.log('error'));\ns.on('close', () => console.log('close'));";
    assert.deepEqual(lastConsole(run(code, 'node')), ['error', 'close']);
  });

  test('(b) Node-only APIs in the browser, browser-only APIs in Node', () => {
    const errorsOf = (code: string, mode: Mode) =>
      (run(code, mode).at(-1)?.console ?? []).filter((c) => c.type === 'error').map((c) => c.text);
    const nodeOnly = (n: string) => `Uncaught ReferenceError: ${messages.errors.nodeOnlyApi(n)}`;
    assert.deepEqual(errorsOf('setImmediate(() => {});', 'browser'), [nodeOnly('setImmediate')]);
    assert.deepEqual(errorsOf('process.nextTick(() => {});', 'browser'), [nodeOnly('process')]);
    assert.deepEqual(errorsOf('console.log(process.env);', 'browser'), [nodeOnly('process')]);
    assert.deepEqual(errorsOf("require('fs');", 'browser'), [nodeOnly('require')]);
    assert.deepEqual(errorsOf("fs.readFile('x', () => {});", 'browser'), [nodeOnly('fs')]);
    assert.deepEqual(errorsOf('crypto.pbkdf2(1, 2, 3, 4, 5, () => {});', 'browser'), [nodeOnly('crypto')]);
    assert.deepEqual(errorsOf('requestAnimationFrame(() => {});', 'node'), [
      `Uncaught ReferenceError: ${messages.errors.browserOnlyApi('requestAnimationFrame')}`,
    ]);
  });

  test('(c) the 4 ms nesting note appears only when the clamp applied', () => {
    const note = 'nesting level > 5';
    const flat = run('setTimeout(() => {}, 1.5); setTimeout(() => {}, -3); setTimeout(() => {});', 'browser');
    assert.ok(!flat.some((s) => s.msg.includes(note)));
    const nested = examples.find((e) => e.slug === 'nested-settimeout-clamp');
    assert.ok(nested);
    const msgs = run(nested.code, 'browser').filter((s) =>
      s.msg.startsWith('setTimeout: the browser starts'),
    );
    // 8 timers: nesting levels 0..5 are not clamped, levels 6 and 7 are
    assert.deepEqual(
      msgs.map((s) => s.msg.includes(note)),
      [false, false, false, false, false, false, true, true],
    );
  });

  test('(d) the step cap uses the stop message', () => {
    const r = simulate('setTimeout(() => {}, 0);', 'browser', { maxSteps: 3 });
    assert.ok(r.ok);
    assert.equal(r.trace.at(-1)?.msg, messages.stop.stepLimit(3));
    assert.ok(!r.trace.some((s) => /starv/i.test(s.msg) && s !== r.trace.at(-1)));
  });

  test('compile errors come back as ok: false', () => {
    const r = simulate('function f( {', 'browser');
    assert.equal(r.ok, false);
  });
});

describe('spec details checked against real Node', () => {
  test('resolving with a native promise costs two extra microtask ticks', () => {
    const code = [
      'const p = Promise.resolve();',
      "new Promise((r) => r(p)).then(() => console.log('unwrapped'));",
      "p.then(() => console.log('a')).then(() => console.log('b')).then(() => console.log('c'));",
    ].join('\n');
    assert.deepEqual(lastConsole(run(code, 'node')), realNode(code));
  });

  const asyncSyntax: Record<string, string> = {
    'expression-body async arrow': 'const f = async (x) => x * 2;\nf(2).then(console.log);',
    'await binds tighter than +':
      'const g = async () => 1;\nconst f = async (x) => await g() + x;\nf(2).then(console.log);',
    'bare-parameter async arrow': 'const f = async x => x + 1;\nf(1).then(console.log);',
    'async class method': 'class A { async m() { await null; return 5; } }\nnew A().m().then(console.log);',
    'async object method': 'const o = { async m() { await null; return 6; } };\no.m().then(console.log);',
    'await on a member call':
      "const o = { p: Promise.resolve('v') };\n(async () => { console.log(await o.p.then((x) => x + '!')); })();",
    'nested await': 'const id = async (x) => x;\n(async () => { console.log(await id(await id(3))); })();',
  };
  for (const [name, code] of Object.entries(asyncSyntax)) {
    test(name, () => assert.deepEqual(lastConsole(run(code, 'node')), realNode(code)));
  }
});

describe('pseudocode panel', () => {
  // The line each step highlights, deduplicated in order: the path the loop takes through its pseudocode.
  const path = (code: string, mode: Mode) => {
    const r = simulate(code, mode);
    assert.ok(r.ok);
    const seen: string[] = [];
    for (const [i, s] of r.trace.entries()) {
      const key = pseudocodeLines(mode, s, r.trace[i - 1]).join('+');
      if (key && seen.at(-1) !== key) seen.push(key);
    }
    return seen;
  };

  test('browser: script, then microtasks, then the task', () => {
    const code =
      "setTimeout(() => console.log('t'), 0);\nPromise.resolve().then(() => console.log('m'));\nconsole.log('s');";
    const p = path(code, 'browser');
    assert.equal(p[0], '1+5');
    const micro = p.findIndex((k) => k === '7' || k === '6+7');
    const task = p.lastIndexOf('5'); // the script also runs on line 5: it is the first task
    assert.ok(micro > 0 && task > micro, p.join(' → '));
    for (const k of p) for (const n of k.split('+')) assert.ok(Number(n) <= pseudocode.browser.length);
  });

  test('node: nextTick before promises in the main module, then a phase callback', () => {
    const code =
      "setTimeout(() => console.log('t'), 0);\nPromise.resolve().then(() => console.log('p'));\nprocess.nextTick(() => console.log('n'));";
    const p = path(code, 'node');
    assert.equal(p[0], '1');
    assert.ok(p.indexOf('2') < p.indexOf('3') && p.indexOf('3') < p.indexOf('7'), p.join(' → '));
    for (const k of p) for (const n of k.split('+')) assert.ok(Number(n) <= pseudocode.node.length);
  });

  test('a step that queues a callback also lights the line that pushes it', () => {
    const lit = (code: string, mode: Mode, msg: RegExp) => {
      const r = simulate(code, mode);
      assert.ok(r.ok);
      const i = r.trace.findIndex((s) => msg.test(s.msg));
      assert.ok(i > 0, `no step matches ${msg}`);
      return pseudocodeLines(mode, r.trace[i]!, r.trace[i - 1]).map((n) => pseudocode[mode][n - 1]!);
    };
    const b = "setTimeout(() => console.log('t'), 0);\nPromise.resolve().then(() => console.log('m'));";
    assert.ok(lit(b, 'browser', /^setTimeout/).some((l) => l.includes('taskQueue.push(cb)')));
    assert.ok(lit(b, 'browser', /^\.then\(\)/).some((l) => l.includes('microtaskQueue.push')));
    assert.ok(lit(b, 'browser', /timer expired/).some((l) => l.includes('taskQueue.push(cb)')));
    const n = 'process.nextTick(() => {});\nsetImmediate(() => {});';
    assert.ok(lit(n, 'node', /^process\.nextTick/).some((l) => l.includes('nextTickQueue.push')));
    assert.ok(lit(n, 'node', /^setImmediate/).some((l) => l.includes('phase.queue.push')));
  });
});

describe('stack limit', () => {
  test('an API call at the limit throws before it queues anything', () => {
    const code =
      "let depth = 0;\nfunction f() { depth++; setTimeout(() => console.log('timer')); f(); }\ntry { f(); } catch (e) { console.log(e.name); }";
    const r = simulate(code, 'browser');
    assert.ok(r.ok);
    const out = r.trace.at(-1)!.console.map((l) => l.text);
    const timers = out.filter((t) => t === 'timer').length;
    assert.equal(out[0], 'RangeError');
    // one timer per call that got past setTimeout; the call that hit the limit queued none
    assert.ok(timers > 0 && timers < 40, String(timers));
    assert.equal(r.trace.at(-1)!.apis.length, 0);
  });
});

describe('audit fixes', () => {
  const out = (code: string, mode: Mode = 'browser') => {
    const r = simulate(code, mode);
    assert.ok(r.ok, r.ok ? '' : r.error);
    return r.trace.at(-1)!.console.map((l) => l.text);
  };

  test('a function head in a comment or a string is not compiled', () => {
    assert.deepEqual(out("// function foo() {\nconsole.log('a');"), ['a']);
    assert.deepEqual(out('console.log("function foo() { hi");'), ['function foo() { hi']);
  });

  test('await works inside a template literal', () => {
    assert.deepEqual(out('(async () => { console.log(`got ${await Promise.resolve(1)}`); })();'), ['got 1']);
  });

  test('Promise.allSettled, any and withResolvers', () => {
    assert.deepEqual(
      out(
        'Promise.allSettled([1, Promise.reject(2)]).then((r) => console.log(r.map((x) => x.status).join()))',
      ),
      ['fulfilled,rejected'],
    );
    assert.deepEqual(
      out(
        "Promise.any([Promise.reject(1), Promise.resolve('ok')]).then(console.log);\nPromise.any([Promise.reject(1)]).catch((e) => console.log(e.name, e.errors.length));",
      ),
      ['ok', 'AggregateError 1'],
    );
    assert.deepEqual(
      out("const { promise, resolve } = Promise.withResolvers();\npromise.then(console.log);\nresolve('w');"),
      ['w'],
    );
  });

  // real Node 26: i 1, t3, i 2, t6 (the interval is re-armed from the time its callback started)
  test('node: a slow interval callback does not push its next run back', () => {
    const code =
      "let n = 0;\nconst id = setInterval(() => { console.log('i ' + ++n); blockFor(3); if (n === 2) clearInterval(id); }, 2);\nsetTimeout(() => console.log('t3'), 3);\nsetTimeout(() => console.log('t6'), 6);";
    assert.deepEqual(out(code, 'node'), ['i 1', 't3', 'i 2', 't6']);
  });

  // real Node 26: tick 1, imm, tick 2, imm, tick 3, imm
  test('node: an interval that is always late still runs once per loop turn', () => {
    const code =
      "let n = 0;\nconst id = setInterval(() => { console.log('tick ' + ++n); setImmediate(() => console.log('imm')); blockFor(5); if (n === 3) clearInterval(id); }, 2);";
    assert.deepEqual(out(code, 'node'), ['tick 1', 'imm', 'tick 2', 'imm', 'tick 3', 'imm']);
  });

  // real Node 26: a, same list, imm, other list
  test('node: a timer that expires during the timers phase waits for the next turn', () => {
    const code =
      "setTimeout(() => { console.log('a'); setImmediate(() => console.log('imm')); blockFor(6); }, 2);\nsetTimeout(() => console.log('other list'), 4);\nsetTimeout(() => console.log('same list'), 2);";
    assert.deepEqual(out(code, 'node'), ['a', 'same list', 'imm', 'other list']);
  });

  test('browser: microtasks keep the nesting level of their timer task', () => {
    const code =
      'const sleep = (ms) => new Promise((r) => setTimeout(r, ms));\n(async () => { for (let i = 0; i < 8; i++) { await sleep(0); console.log(performance.now()); } })();';
    assert.deepEqual(out(code), ['0', '0', '0', '0', '0', '0', '4', '8']);
  });

  test('a rAF callback queued while painting is told the next frame time', () => {
    const r = simulate(
      'requestAnimationFrame(function a() { requestAnimationFrame(function b() {}); });',
      'browser',
    );
    assert.ok(r.ok);
    const said = r.trace.map((s) => /next frame at t = (\d+)/.exec(s.msg)?.[1]).filter(Boolean);
    assert.deepEqual(said, ['16', '32']);
  });

  test('bad delays do not break the clock', () => {
    assert.deepEqual(out("blockFor('x');\nsetTimeout(() => console.log(performance.now()), Infinity);"), [
      '0',
    ]);
  });
});

describe('tokens', () => {
  test('theme-color meta tags repeat the --bg of each theme', () => {
    const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
    const html = readFileSync(new URL('../src/layouts/Base.astro', import.meta.url), 'utf8');
    const bg = [...css.matchAll(/--bg: (#\w+);/g)].map((m) => m[1]);
    const meta = [...html.matchAll(/name="theme-color" content="(#\w+)"/g)].map((m) => m[1]);
    assert.equal(bg.length, 2);
    assert.deepEqual(meta, bg);
  });

  test('Date.now() follows the virtual clock', () => {
    const r = simulate('const a = Date.now();\nblockFor(50);\nconsole.log(Date.now() - a);', 'browser');
    assert.ok(r.ok);
    assert.equal(r.trace.at(-1)!.console[0]!.text, '50');
  });
});
