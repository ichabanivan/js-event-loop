// Source transform: tag API calls with line numbers, give named functions a stack frame,
// turn async/await into generators. Ported from engine.js.
import { messages } from '../../data/messages.ts';

// shortcut: regex-based (outside strings/comments only). Handles async functions, arrows (block or
// expression body) and methods; parameters with nested parentheses (e.g. default calls) are not rewritten.
const P = '(^|[^\\w$.])';
type Replacer = (line: number) => (match: string, ...groups: string[]) => string;
const TAGS: readonly (readonly [RegExp, Replacer])[] = [
  [
    new RegExp(
      P + '(setTimeout|setInterval|setImmediate|queueMicrotask|requestAnimationFrame|fetch|blockFor)\\s*\\(',
      'g',
    ),
    (L) => (_m, pre, n) => `${pre}__api.${n}(${L},`,
  ],
  [new RegExp(P + 'process\\.nextTick\\s*\\(', 'g'), (L) => (_m, pre) => `${pre}__api.nextTick(${L},`],
  [
    new RegExp(P + 'console\\.(log|info|warn|error)\\s*\\(', 'g'),
    (L) => (_m, pre) => `${pre}__api.log(${L},`,
  ],
  [new RegExp(P + 'fs\\.readFile\\s*\\(', 'g'), (L) => (_m, pre) => `${pre}__api.readFile(${L},`],
  [new RegExp(P + 'crypto\\.pbkdf2\\s*\\(', 'g'), (L) => (_m, pre) => `${pre}__api.pbkdf2(${L},`],
  [/\.(then|catch|finally)\s*\(/g, (L) => (_m, n) => `.${n}_(${L},`],
];
const API_NAMES: Record<string, string> = {
  log: 'console.log',
  nextTick: 'process.nextTick',
  readFile: 'fs.readFile',
  pbkdf2: 'crypto.pbkdf2',
};

function skipString(s: string, i: number, q: string): number {
  for (i++; i < s.length; i++) {
    if (s[i] === '\\') i++;
    else if (s[i] === q) return i;
  }
  return i;
}
function skipTemplate(s: string, i: number): number {
  for (i++; i < s.length; i++) {
    if (s[i] === '\\') i++;
    else if (s[i] === '`') return i;
    else if (s[i] === '$' && s[i + 1] === '{') i = matchBrace(s, i + 1);
  }
  return i;
}
function matchBrace(s: string, pos: number): number {
  let depth = 0;
  for (let i = pos; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'") i = skipString(s, i, c);
    else if (c === '`') i = skipTemplate(s, i);
    else if (c === '/' && s[i + 1] === '/') {
      i = s.indexOf('\n', i);
      if (i < 0) return -1;
    } else if (c === '/' && s[i + 1] === '*') {
      i = s.indexOf('*/', i) + 1;
      if (i <= 0) return -1;
    } else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return i;
  }
  return -1;
}

/** Apply f only to code outside strings/comments; f gets (segment, startIndex). */
function mapCode(s: string, f: (seg: string, start: number) => string, base = 0): string {
  let out = '';
  let last = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    let end = -1;
    if (c === '"' || c === "'") end = skipString(s, i, c);
    else if (c === '`') {
      // template literal: its text is skipped, but each ${…} holds code
      out += f(s.slice(last, i), base + last) + '`';
      let k = i + 1;
      for (; k < s.length && s[k] !== '`'; k++) {
        const close = s[k] === '$' && s[k + 1] === '{' ? matchBrace(s, k + 1) : -1;
        if (close >= 0) {
          out += '${' + mapCode(s.slice(k + 2, close), f, base + k + 2) + '}';
          k = close;
        } else if (s[k] === '\\') out += s[k] + (s[++k] ?? '');
        else out += s[k];
      }
      if (k < s.length) out += '`';
      last = k + 1;
      i = k;
      continue;
    } else if (c === '/' && s[i + 1] === '/') {
      end = s.indexOf('\n', i);
      end = end < 0 ? s.length - 1 : end - 1;
    } else if (c === '/' && s[i + 1] === '*') {
      end = s.indexOf('*/', i) + 1;
      if (end <= 0) end = s.length - 1;
    }
    if (end >= 0) {
      out += f(s.slice(last, i), base + last) + s.slice(i, end + 1);
      last = end + 1;
      i = end;
    }
  }
  return out + f(s.slice(last), base + last);
}

/** Same length as `s`, with strings and comments blanked, so a regex only finds real code. */
const codeOnly = (s: string): string => {
  let masked = '';
  let pos = 0;
  mapCode(s, (seg, start) => {
    masked += s.slice(pos, start).replace(/[^\n]/g, ' ') + seg;
    pos = start + seg.length;
    return seg;
  });
  return masked + s.slice(pos).replace(/[^\n]/g, ' ');
};

/**
 * End (exclusive) of an arrow's expression body starting at `pos`: the first `,` `;` or newline at depth 0,
 * or a closing bracket that belongs to the surrounding code.
 */
function expressionEnd(s: string, pos: number): number {
  let depth = 0;
  for (let i = pos; i < s.length; i++) {
    const c = s[i]!;
    if (c === '"' || c === "'") i = skipString(s, i, c);
    else if (c === '`') i = skipTemplate(s, i);
    else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) {
      if (depth === 0) return i;
      depth--;
    } else if (depth === 0 && (c === ',' || c === ';' || c === '\n')) return i;
  }
  return s.length;
}

/** `async (x) => expr` → `async (x) => { return expr }`, on the same line, so the block pass handles it. */
function blockifyAsyncArrows(code: string): string {
  const EXPR_ARROW = /\basync\s*(\([^()]*\)|[A-Za-z_$][\w$]*)\s*=>\s*(?!\{|\s)/g;
  const starts = [...codeOnly(code).matchAll(EXPR_ARROW)].map((m) => m.index + m[0].length).reverse();
  for (const start of starts) {
    const end = expressionEnd(code, start);
    code = `${code.slice(0, start)}{return ${code.slice(start, end).trimEnd()}}${code.slice(end)}`;
  }
  return code;
}

/** Index just past the bracket that closes the one at `i` (any of ( [ {), skipping strings. */
function closeBracket(s: string, i: number): number {
  let depth = 0;
  for (; i < s.length; i++) {
    const c = s[i]!;
    if (c === '"' || c === "'") i = skipString(s, i, c);
    else if (c === '`') i = skipTemplate(s, i);
    else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c) && --depth === 0) return i + 1;
  }
  return s.length;
}

/** End (exclusive) of `await`'s operand at `pos`: a primary expression plus `.x`, `?.x`, `[…]`, `(…)`, `` `…` ``. */
function awaitOperandEnd(s: string, pos: number): number {
  let i = pos;
  while (/[ \t]/.test(s[i] ?? '')) i++;
  if (s.startsWith('new ', i)) i += 4;
  const c = s[i] ?? '';
  if ('([{'.includes(c)) i = closeBracket(s, i);
  else if (c === '"' || c === "'") i = skipString(s, i, c) + 1;
  else if (c === '`') i = skipTemplate(s, i) + 1;
  else while (/[\w$]/.test(s[i] ?? '')) i++;
  for (;;) {
    const rest = s.slice(i);
    const member = /^\s*\??\.\s*[A-Za-z_$][\w$]*/.exec(rest);
    if (member) i += member[0].length;
    else if (/^\??\.?[([]/.test(rest)) i = closeBracket(s, i + rest.search(/[([]/));
    else if (rest[0] === '`') i = skipTemplate(s, i) + 1;
    else return i;
  }
}

const AWAIT_MARK = '\u0000await\u0000';

/** `await x + 1` → `(yield x) + 1`: await is a unary operator, while a bare yield would take `x + 1`. */
function awaitToYield(code: string): string {
  const marked = mapCode(code, (seg) => seg.replace(/\bawait\b/g, AWAIT_MARK));
  const parts = marked.split(AWAIT_MARK);
  // Right to left, so an inner await is already a parenthesized `(yield …)` when its outer one is wrapped.
  let out = parts.pop() ?? '';
  while (parts.length) {
    const end = awaitOperandEnd(out, 0);
    out = `${parts.pop()}(yield ${out.slice(0, end).trimStart()})${out.slice(end)}`;
  }
  return out;
}

interface Head {
  i: number;
  len: number;
  type: 'fn' | 'afn' | 'aarrow' | 'amethod';
  name: string;
  params: string;
}

export function transform(src: string): string {
  let code = mapCode(src, (seg, start) => {
    const L = src.slice(0, start).split('\n').length;
    return seg
      .split('\n')
      .map((ln, k) => {
        for (const [re, mk] of TAGS) ln = ln.replace(re, mk(L + k));
        return ln;
      })
      .join('\n');
  });

  code = blockifyAsyncArrows(code);

  const heads: Head[] = [];
  const FN = /\b(async\s+)?function\s*([A-Za-z_$][\w$]*)?\s*\(([^()]*)\)\s*\{/g;
  const AARROW = /\basync\s*(\([^()]*\)|[A-Za-z_$][\w$]*)\s*=>\s*\{/g;
  const real = codeOnly(code); // a head inside a comment or a string is not a function
  for (const m of real.matchAll(FN)) {
    heads.push({
      i: m.index,
      len: m[0].length,
      type: m[1] ? 'afn' : 'fn',
      name: m[2] ?? '',
      params: m[3] ?? '',
    });
  }
  for (const m of real.matchAll(AARROW)) {
    heads.push({ i: m.index, len: m[0].length, type: 'aarrow', name: '', params: m[1] ?? '' });
  }
  // `async name(params) {` in a class or object literal (not `async function`, matched above).
  const AMETHOD = /(?<![\w$.])async\s+(?!function\b)([A-Za-z_$][\w$]*)\s*\(([^()]*)\)\s*\{/g;
  for (const m of real.matchAll(AMETHOD)) {
    heads.push({ i: m.index, len: m[0].length, type: 'amethod', name: m[1] ?? '', params: m[2] ?? '' });
  }
  // right-to-left so indexes of heads not yet processed stay valid; no newlines are added
  heads.sort((a, b) => b.i - a.i);
  for (const h of heads) {
    const open = h.i + h.len - 1;
    const close = matchBrace(code, open);
    if (close < 0) throw new SyntaxError(messages.errors.missingBrace);
    const L = code.slice(0, h.i).split('\n').length;
    const body = code.slice(open + 1, close);
    const label = JSON.stringify(
      h.name ? h.name + '()' : h.type === 'aarrow' ? 'async () => {…}' : 'function () {…}',
    );
    let rep: string;
    if (h.type === 'fn')
      rep = `function ${h.name}(${h.params}){__enter(${label},${L});try{${body}}finally{__exit()}}`;
    else if (h.type === 'afn' || h.type === 'amethod')
      rep = `${h.type === 'afn' ? 'function ' : ''}${h.name}(${h.params}){__enter(${label},${L});try{return __async(function*(){${body}}.bind(this),${label},${L})}finally{__exit()}}`;
    else
      rep = `${h.params[0] === '(' ? h.params : '(' + h.params + ')'}=>__async(function*(){${body}}.bind(this),${label},${L})`;
    code = code.slice(0, h.i) + rep + code.slice(close + 1);
  }
  return awaitToYield(code);
}

/** Explicit chip labels for runtime-made functions (resolve/reject). */
export const fnLabels = new WeakMap<object, string>();

/** Longest callback label before it is cut with an ellipsis. */
const LABEL_MAX = 46;

/** Readable label for a callback, reversing the transform noise. */
export function pretty(fn: unknown): string {
  if (typeof fn !== 'function') return String(fn);
  const own = fnLabels.get(fn);
  if (own) return own;
  let s = String(fn);
  const named = /^function\s+([\w$]+)/.exec(s);
  if (named) return named[1] + '()';
  s = s
    .replace(/__api\.(\w+)\(\d+,\s*/g, (_x, n: string) => (API_NAMES[n] ?? n) + '(')
    .replace(/\.(then|catch|finally)_\(\d+,\s*/g, '.$1(')
    .replace(/__enter\([^)]*\);try\{/g, '')
    .replace(/\}finally\{__exit\(\)\}/g, '')
    .replace(/return __async\(function\*\(\)\{/g, '')
    .replace(/__async\(function\*\(\)\{/g, 'async {')
    .replace(/\}\.bind\(this\),"[^"]*",\d+\)/g, '}')
    .replace(/\byield\b/g, 'await')
    .replace(/,\)/g, ')')
    .replace(/\s+/g, ' ')
    .trim();
  return s.length > LABEL_MAX ? s.slice(0, LABEL_MAX - 1) + '…' : s;
}

/** True for user functions that push their own frame via __enter. */
export const selfFramed = (fn: unknown): boolean =>
  typeof fn === 'function' && /^function[^{]*\{__enter\(/.test(String(fn));
