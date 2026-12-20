// Source transform: tag API calls with line numbers, give named functions a stack frame,
// turn async/await into generators. Ported from engine.js.
import { errors } from '../../data/messages.ts';

// shortcut: regex-based (outside strings/comments only); exotic syntax such as async methods or
// async arrows with an expression body is not rewritten. Fine for demo snippets.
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
function mapCode(s: string, f: (seg: string, start: number) => string): string {
  let out = '';
  let last = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    let end = -1;
    if (c === '"' || c === "'") end = skipString(s, i, c);
    else if (c === '`') end = skipTemplate(s, i);
    else if (c === '/' && s[i + 1] === '/') {
      end = s.indexOf('\n', i);
      end = end < 0 ? s.length - 1 : end - 1;
    } else if (c === '/' && s[i + 1] === '*') {
      end = s.indexOf('*/', i) + 1;
      if (end <= 0) end = s.length - 1;
    }
    if (end >= 0) {
      out += f(s.slice(last, i), last) + s.slice(i, end + 1);
      last = end + 1;
      i = end;
    }
  }
  return out + f(s.slice(last), last);
}

interface Head {
  i: number;
  len: number;
  type: 'fn' | 'afn' | 'aarrow';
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

  const heads: Head[] = [];
  const FN = /\b(async\s+)?function\s*([A-Za-z_$][\w$]*)?\s*\(([^()]*)\)\s*\{/g;
  const AARROW = /\basync\s*(\([^()]*\)|[A-Za-z_$][\w$]*)\s*=>\s*\{/g;
  for (const m of code.matchAll(FN)) {
    heads.push({
      i: m.index,
      len: m[0].length,
      type: m[1] ? 'afn' : 'fn',
      name: m[2] ?? '',
      params: m[3] ?? '',
    });
  }
  for (const m of code.matchAll(AARROW)) {
    heads.push({ i: m.index, len: m[0].length, type: 'aarrow', name: '', params: m[1] ?? '' });
  }
  // right-to-left so indexes of heads not yet processed stay valid; no newlines are added
  heads.sort((a, b) => b.i - a.i);
  for (const h of heads) {
    const open = h.i + h.len - 1;
    const close = matchBrace(code, open);
    if (close < 0) throw new SyntaxError(errors.missingBrace);
    const L = code.slice(0, h.i).split('\n').length;
    const body = code.slice(open + 1, close);
    const label = JSON.stringify(
      h.name ? h.name + '()' : h.type === 'aarrow' ? 'async () => {…}' : 'function () {…}',
    );
    let rep: string;
    if (h.type === 'fn')
      rep = `function ${h.name}(${h.params}){__enter(${label},${L});try{${body}}finally{__exit()}}`;
    else if (h.type === 'afn')
      rep = `function ${h.name}(${h.params}){__enter(${label},${L});try{return __async(function*(){${body}}.bind(this),${label},${L})}finally{__exit()}}`;
    else
      rep = `${h.params[0] === '(' ? h.params : '(' + h.params + ')'}=>__async(function*(){${body}}.bind(this),${label},${L})`;
    code = code.slice(0, h.i) + rep + code.slice(close + 1);
  }
  return mapCode(code, (seg) => seg.replace(/\bawait\b/g, 'yield'));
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
