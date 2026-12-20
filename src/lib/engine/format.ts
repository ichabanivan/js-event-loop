// console.log-style formatting of user values.
import { PromiseState } from './state.ts';

/** `top` = a direct console.log argument, where strings print without quotes. */
export function formatValue(v: unknown, top = false): string {
  if (typeof v === 'string') return top ? v : JSON.stringify(v);
  if (typeof v === 'function') return `[Function ${v.name || 'anonymous'}]`;
  if (v instanceof Error) return `${v.name}: ${v.message}`;
  if (v instanceof PromiseState) return `Promise { <${v._state}> }`;
  if (v && typeof v === 'object') {
    try {
      return JSON.stringify(v);
    } catch {
      return String(v);
    }
  }
  return String(v);
}
