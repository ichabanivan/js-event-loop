// fetch() and a net socket whose connection is always refused (drives Node's pending and close phases).
import { messages } from '../../data/messages.ts';
import { formatValue } from './format.ts';
import type { PromiseCtor, SimPromise } from './promise.ts';
import { record } from './recorder.ts';
import { currentLine, recordCall, setLine } from './stack.ts';
import { makeJob, nextId, type FetchOp, type Fn, type Job, type NetOp, type SimState } from './state.ts';
import { pretty } from './transform.ts';

const { network } = messages;

/** Virtual time until a refused connection reports its error. */
const CONNECT_REFUSED_MS = 2;

export function startFetch(sim: SimState, PromiseClass: PromiseCtor, line: number, url: unknown): SimPromise {
  setLine(sim, line);
  let resolve: Fn = () => {};
  const p = new PromiseClass((r: Fn) => {
    resolve = r;
  });
  const response = {
    ok: true,
    status: 200,
    url,
    json: () => PromiseClass.resolve({ id: 1, url }),
    text: () => PromiseClass.resolve('ok'),
  };
  const op: FetchOp = {
    id: nextId(sim),
    label: `fetch ${String(url)}`,
    type: 'fetch',
    url: String(url),
    line,
    due: sim.clock + sim.timings.fetchMs,
    done: () => resolve(response),
  };
  sim.apis.push(op);
  recordCall(
    sim,
    `fetch(${formatValue(url)})`,
    line,
    network.fetchStart(sim.isNode, sim.timings.fetchMs),
    'io',
    'apis',
  );
  return p;
}

interface Socket {
  on(ev: string, cb: Fn): Socket;
  once(ev: string, cb: Fn): Socket;
  destroy(): Socket;
  end(): Socket;
}

export function connectSocket(sim: SimState, port: unknown): Socket {
  const handlers: Record<string, Fn[]> = { error: [], close: [], connect: [] };
  let closed = false;
  const handlerJobs = (ev: string, line: number, args?: unknown[]): Job[] =>
    (handlers[ev] ?? []).map((cb) => makeJob(sim, `'${ev}': ${pretty(cb)}`, cb, line, args));
  const close = (): void => {
    if (closed) return;
    closed = true;
    const i = sim.apis.indexOf(op);
    if (i >= 0) sim.apis.splice(i, 1);
    sim.q.close.push(...handlerJobs('close', currentLine(sim)));
    record(sim, network.socketClose, 'io', 'close');
  };
  const socket: Socket = {
    on(ev, cb) {
      (handlers[ev] ??= []).push(cb);
      return socket;
    },
    once(ev, cb) {
      return socket.on(ev, cb);
    },
    destroy() {
      close();
      return socket;
    },
    end() {
      close();
      return socket;
    },
  };
  const op: NetOp = {
    id: nextId(sim),
    label: `net.connect(${String(port)})`,
    type: 'net',
    due: sim.clock + CONNECT_REFUSED_MS,
    line: currentLine(sim),
    fail() {
      const err = Object.assign(new Error(`connect ECONNREFUSED 127.0.0.1:${String(port)}`), {
        code: 'ECONNREFUSED',
      });
      sim.q.pending.push(...handlerJobs('error', op.line, [err]));
      closed = true;
      // real Node emits 'error' first, then 'close': close handlers wait until the pending phase ran
      sim.deferredClose.push(...handlerJobs('close', op.line));
    },
  };
  sim.apis.push(op);
  recordCall(sim, `net.connect(${String(port)})`, currentLine(sim), network.netConnect, 'io', 'apis');
  return socket;
}
