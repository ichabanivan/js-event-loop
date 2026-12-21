// Main-thread API: one worker per run, killed after DEFAULT_TIMINGS.timeoutMs.
import { messagesFor } from '../../data/messages.ts';
import type { Locale } from '../locales.ts';
import { DEFAULT_TIMINGS } from './index.ts';
import type { Mode, SimResult } from './types.ts';

export function runSimulation(code: string, mode: Mode, locale: Locale): Promise<SimResult> {
  const messages = messagesFor(locale);
  return new Promise((resolve) => {
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    const finish = (result: SimResult) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(result);
    };
    const timer = setTimeout(
      () => finish({ ok: false, error: messages.stop.timeout(DEFAULT_TIMINGS.timeoutMs / 1000) }),
      DEFAULT_TIMINGS.timeoutMs,
    );
    worker.addEventListener('message', (e: MessageEvent<SimResult>) => finish(e.data));
    worker.addEventListener('error', (e) =>
      finish({ ok: false, error: messages.program.codeError(e.message) }),
    );
    worker.postMessage({ code, mode, locale });
  });
}
