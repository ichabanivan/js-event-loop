// Site name, per-page meta and OG texts, and the intro page copy for `/`.
import { exampleGroups } from './ui.ts';
import type { Widen } from '../lib/locales.ts';

export const site = {
  name: 'Event Loop Visualizer',
  shortName: 'Event Loop',
  locale: 'en_US',
  lang: 'en',
  credit: 'Several examples come from the book “Distributed Systems with Node.js” by Thomas Hunter II.',
  /** schema.org fields for the JSON-LD in every page head. */
  schema: {
    inLanguage: 'en-US',
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Any (web browser)',
    learningResourceType: 'interactive visualization',
    teaches: 'The JavaScript event loop in browsers and Node.js',
  },
} as const;

export type PageMeta = {
  readonly title: string;
  readonly description: string;
  readonly ogTitle: string;
  readonly ogDescription: string;
};

export const pages = {
  '/': {
    title: 'Event Loop Visualizer: JavaScript in the Browser and Node.js',
    description:
      'Step through JavaScript code and watch the event loop work: the call stack, task and microtask queues, Node.js phases, nextTick and the libuv thread pool.',
    ogTitle: 'Event Loop Visualizer',
    ogDescription: 'See the JavaScript event loop step by step, in the browser and in Node.js.',
  },
  '/browser/': {
    title: 'Browser Event Loop Visualizer: Call Stack, Tasks and Microtasks',
    description:
      'Watch browser JavaScript run step by step: the call stack, Web APIs, the task queue, the microtask queue, requestAnimationFrame and rendering.',
    ogTitle: 'Browser Event Loop Visualizer',
    ogDescription: 'Step through setTimeout, promises, async/await and requestAnimationFrame in the browser.',
  },
  '/node/': {
    title: 'Node.js Event Loop Visualizer: Phases, nextTick and the Thread Pool',
    description:
      'Watch Node.js run code step by step: event loop phases, the nextTick and promise queues, setImmediate, and the libuv thread pool.',
    ogTitle: 'Node.js Event Loop Visualizer',
    ogDescription: 'Step through timers, setImmediate, process.nextTick, promises and I/O in Node.js.',
  },
  '/theory/': {
    title: 'How Asynchronous JavaScript Works: Call Stack, Heap, Queues and the Event Loop',
    description:
      'An illustrated guide to asynchronous JavaScript: one thread, the call stack and stack overflow, the heap, queues, callbacks, promises, async/await, timers, the browser and Node.js event loops, and Web Workers.',
    ogTitle: 'How asynchronous JavaScript works',
    ogDescription: 'Threads, the stack, the heap, queues, promises and the event loop, drawn step by step.',
  },
  '/404': {
    title: 'Page not found | Event Loop Visualizer',
    description: 'This page does not exist. Open the browser or Node.js event loop visualizer instead.',
    ogTitle: 'Page not found',
    ogDescription: 'This page does not exist.',
  },
} as const satisfies Record<string, PageMeta>;

export const nav = {
  home: 'Home',
  browser: 'Browser',
  node: 'Node.js',
  theory: 'Theory',
  skipToContent: 'Skip to content',
  themeToggle: 'Dark theme',
  /** Label of the language switcher. */
  language: 'Language',
} as const;

export const notFound = {
  heading: 'Page not found',
  body: 'The page you’re looking for doesn’t exist. Try one of the visualizers:',
  links: { browser: 'Browser visualizer', node: 'Node.js visualizer', home: 'Back to the home page' },
} as const;

/** Intro page copy for `/`. Crawlable, static HTML. ~330 words. */
export const home = {
  heading: 'See the JavaScript event loop, one step at a time',
  lead: 'A step-by-step visualizer for the event loop in the browser and in Node.js.',
  cta: {
    browser: 'Open the browser visualizer',
    node: 'Open the Node.js visualizer',
    theory: 'Read the illustrated theory',
  },
  /** Looping hero demo: three lines, three chips, the order they print in. */
  demo: {
    aria: 'Animated example: a timer callback and a promise callback wait in their queues while synchronous code runs first, so the console prints sync, micro, task.',
    code: [
      "setTimeout(() => log('task'), 0);",
      "Promise.resolve().then(() => log('micro'));",
      "log('sync');",
    ],
    boxes: { stack: 'Call stack', micro: 'Microtasks', tasks: 'Tasks' },
    console: 'Console',
    chips: { task: "log('task')", micro: "log('micro')", sync: "log('sync')" },
    output: { task: 'task', micro: 'micro', sync: 'sync' },
  },
  sections: [
    {
      heading: 'What problem does the event loop solve?',
      paragraphs: [
        'JavaScript runs your code on a single thread with one call stack, so it does one thing at a time. Yet a web page has to react to clicks, wait for the network and repaint, and a Node.js server has to handle many connections at once. The event loop makes this possible. Slow work such as timers, network requests and file reads happens outside the JS thread. When it finishes, its callback joins a queue, and the event loop moves that callback onto the call stack once the stack is empty. While the stack is busy, nothing else can run.',
      ],
    },
    {
      heading: 'Browser vs Node.js',
      paragraphs: [
        'In the browser, each turn of the event loop takes one task (macrotask) from the task queue, such as a `setTimeout` callback or an event, and then runs every microtask: promise callbacks, the code after `await`, and `queueMicrotask`. When a frame is due, `requestAnimationFrame` callbacks run and the browser renders the page.',
        'Node.js runs its event loop on libuv and splits every iteration into phases: timers, pending callbacks, idle and prepare, poll, check, and close callbacks. Each phase has its own queue. After every callback, Node.js drains the nextTick queue and then the promise queue. File system, crypto, `dns.lookup` and zlib work runs in the libuv thread pool, which has 4 threads by default.',
      ],
    },
    {
      heading: 'What the visualizer shows',
      paragraphs: [
        'Each visualizer runs an example in a simulator with virtual time. You see the call stack, the queues, Web APIs or the libuv thread pool, and the console, and every step explains what just happened and why. For several examples, the simulator’s output is checked against real Node.js.',
      ],
    },
    {
      heading: 'How to learn with it',
      paragraphs: [
        `Take the examples in order. In the browser: “${exampleGroups.basics}”, then “${exampleGroups.promises}”, then “${exampleGroups.rendering}”. Then Node.js: “${exampleGroups.queues}”, “${exampleGroups.phases}”, and “${exampleGroups.io}”. Each page then has “${exampleGroups.together}”, one script that uses every kind of work at once, and “${exampleGroups.practice}”: puzzles to test yourself. When a run ends, Next example takes you on.`,
        'Before you step, try Predict the output: put the console lines in the order you expect, then check. Then press Step (→) or Back (←), or Play (Space), and read why each step happens. Every console line is tagged with the queue or phase that printed it. Press Edit to change the code or write your own, then Run (Ctrl/Cmd+Enter).',
      ],
    },
  ],
} as const;

/** Every translatable table above; src/data/<locale>/site.ts exports the same shape. */
export const siteText = { site, pages, nav, notFound, home };
export type SiteStrings = Widen<typeof siteText>;
