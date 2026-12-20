// Module worker: runs one simulation off the main thread, so an endless loop can be terminated.
import { simulate } from './index.ts';
import type { Mode } from './types.ts';

self.addEventListener('message', (e: MessageEvent<{ code: string; mode: Mode }>) => {
  self.postMessage(simulate(e.data.code, e.data.mode));
});
