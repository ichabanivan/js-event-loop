// Module worker: runs one simulation off the main thread, so an endless loop can be terminated.
import { setLocale } from '../../data/messages.ts';
import type { Locale } from '../locales.ts';
import type { Mode } from './types.ts';

self.addEventListener('message', async (e: MessageEvent<{ code: string; mode: Mode; locale: Locale }>) => {
  // Engine modules read the step texts when they load, so pick the language before importing them.
  setLocale(e.data.locale);
  const { simulate } = await import('./index.ts');
  self.postMessage(simulate(e.data.code, e.data.mode));
});
