// Ukrainian UI strings of the visualizer. Same shape as ../ui.ts.
import { SIM_DEFAULTS, type SimTimings, type UiStrings } from '../ui.ts';

const plural = (n: number, one: string, few: string, many: string) => {
  const p = new Intl.PluralRules('uk').select(n);
  return p === 'one' ? one : p === 'few' ? few : many;
};

const toolbar = {
  example: { label: 'Приклад', aria: 'Виберіть приклад' },
  step: { label: 'Крок', title: 'Крок уперед (→)', aria: 'Крок уперед' },
  back: { label: 'Назад', title: 'Крок назад (←)', aria: 'Крок назад' },
  play: { label: 'Пуск', title: 'Відтворити (Пробіл)', aria: 'Відтворити' },
  pause: { label: 'Пауза', title: 'Пауза (Пробіл)', aria: 'Пауза' },
  restart: { label: 'Заново', title: 'На перший крок (Home)', aria: 'Почати заново' },
  edit: { label: 'Змінити', title: 'Редагувати код', aria: 'Редагувати код' },
  run: { label: 'Запустити', title: 'Запустити код (Ctrl/Cmd+Enter)', aria: 'Запустити код' },
  scrubber: { aria: 'Крок', valueText: (step: number, total: number) => `Крок ${step} з ${total}` },
  speed: { label: 'Швидкість', aria: 'Швидкість відтворення', slow: 'Повільно', fast: 'Швидко' },
};

const exampleGroups = {
  basics: 'Основи',
  promises: 'Проміси та async/await',
  rendering: 'Довгі задачі та рендеринг',
  queues: 'nextTick, проміси й таймери',
  phases: 'Фази циклу подій',
  io: 'Пул потоків і голодування',
  together: 'Усе разом',
  practice: 'Практика: вгадайте вивід',
};

const editor = {
  aria: 'Редактор коду',
  leaveHint: 'Натисніть Esc, потім Tab, щоб вийти з редактора',
  errorLine: (line: number) => `Перевірте рядок ${line}: з нього код не читається`,
};

const predict = {
  title: 'Вгадайте вивід',
  intro: 'Перш ніж крокувати, клацніть рядки в тому порядку, в якому, на вашу думку, вони виведуться.',
  pool: 'Рядки для розміщення',
  yours: 'Ваш порядок',
  emptyYours: 'Клацніть рядок вище, щоб поставити його першим',
  undo: 'Скасувати',
  reset: 'Почати знову',
  reveal: 'Показати відповідь',
  answer: 'Справжній порядок',
  score: (right: number, total: number) =>
    right === total
      ? `Усі ${total} на своїх місцях. Пройдіть кроками, щоб побачити чому.`
      : `${right} з ${total} на своїх місцях. Пройдіть кроками, щоб побачити чому.`,
  placeAria: (text: string) => `Поставити «${text}» наступним`,
  right: 'на своєму місці',
  wrong: 'не на своєму місці',
};

const walkthrough = {
  title: (example: string) => `Розбір: ${example}`,
  lead: 'Що відбувається в цьому прикладі, по черзі, і чому.',
};

const panels = {
  code: {
    title: 'Код',
    hintEditing: 'Натисніть «Запустити» або Ctrl/Cmd+Enter',
    hintRunning: 'Підсвічений рядок виконується',
    line: (n: number) => `рядок ${n}`,
  },
  pseudocode: {
    title: 'Цикл подій у псевдокоді',
    subtitle: 'Підсвічено: що цикл робить зараз і в яку чергу щойно потрапив колбек',
  },
  console: {
    title: 'Консоль',
    empty: 'Поки що нічого не виведено',
    source: {
      main: 'синхр.',
      micro: 'мікрозадача',
      promise: 'проміс',
      nextTick: 'nextTick',
      tasks: 'задача',
      raf: 'rAF',
      timers: 'timers',
      pending: 'pending',
      poll: 'poll',
      check: 'check',
      close: 'close',
    },
    sourceAria: (text: string, from: string) => `${text}, виведено з ${from}`,
  },
  explain: {
    aria: 'Пояснення кроку',
    next: (title: string) => `Наступний приклад: ${title}`,
  },
  callStack: {
    title: 'Стек викликів',
    subtitle: 'Один потік, одна справа за раз',
    empty: 'Стек викликів порожній',
  },
  webApis: { title: 'Web APIs', subtitle: 'Таймери й мережа працюють поза потоком JS' },
  microtaskQueue: { title: 'Черга мікрозадач', subtitle: 'then / await / queueMicrotask: виконуються всі' },
  taskQueue: {
    title: 'Черга задач (макрозадачі)',
    subtitle: 'setTimeout, події, мережа: одна за оберт циклу',
  },
  render: {
    title: 'requestAnimationFrame → Рендеринг',
    subtitle: 'Приблизно кожні 16 мс при 60 Гц, якщо стек викликів вільний',
    pipeline: 'Style → Layout → Paint',
  },
  nodeMain: { title: 'main', subtitle: 'Синхронний код модуля (до старту циклу подій)' },
  nodeMicrotasks: {
    title: 'Мікрозадачі',
    subtitle: 'Після КОЖНОГО колбека в будь-якій фазі та після main',
    nextTick: '1. Черга nextTick',
    promise: '2. Promise / queueMicrotask',
  },
  libuv: {
    title: 'libuv',
    subtitle: 'Пул потоків і ОС працюють паралельно з JS',
    timersAndSockets: 'Таймери (купа libuv) і сокети (ОС)',
    threadPool: 'Пул потоків (fs, crypto, dns.lookup, zlib)',
    threadPoolSized: (size: number) =>
      `Пул потоків: ${size} ${plural(size, 'потік', 'потоки', 'потоків')} (fs, crypto, dns.lookup, zlib)`,
    waiting: 'Чекають на вільний потік',
    thread: (n: number) => `потік ${n}`,
    threadBusy: (n: number, info: string) => `потік ${n} · ${info}`,
    free: 'вільний',
    more: (n: number) => `ще ${n}`,
  },
  emptyQueue: 'порожньо',
};

const phases = [
  { id: 'timers', name: 'timers', desc: 'setTimeout / setInterval' },
  { id: 'pending', name: 'pending callbacks', desc: 'Відкладені системні помилки (TCP)' },
  { id: 'idle', name: 'idle, prepare', desc: 'Внутрішня фаза libuv; JS не виконується', internal: true },
  { id: 'poll', name: 'poll', desc: 'Колбеки вводу-виводу (fs, мережа); тут цикл подій чекає' },
  { id: 'check', name: 'check', desc: 'setImmediate' },
  { id: 'close', name: 'close callbacks', desc: "socket.on('close')" },
] as const;

const phaseRing = {
  aria: 'Фази циклу подій Node.js',
  iteration: (n: number) => `Ітерація ${n}`,
  centerMain: 'main',
  centerIteration: 'ітерація',
};

const stepKinds = {
  ready: 'готово',
  running: 'виконується',
  sync: 'синхр.',
  micro: 'мікрозадача',
  macro: 'макрозадача',
  io: 'I/O',
  render: 'рендеринг',
  phase: 'фаза циклу',
  idle: 'очікування',
  done: 'завершено',
  error: 'зупинено',
};

const clock = {
  time: (ms: string, where?: string | null) => (where ? `t = ${ms} · ${where}` : `t = ${ms}`),
  main: 'main',
  iteration: (n: number) => `ітерація ${n}`,
};

const loopIndicator = {
  stackBusy: 'Цикл подій чекає: стек викликів зайнятий',
  idle: 'Цикл подій простоює',
  checkingQueues: 'Цикл подій: стек викликів порожній → перевіряє черги',
  done: 'Цикл подій: усе виконано',
};

const intro = {
  running: 'Код виконується…',
  browser:
    'Браузер: дивіться, як код проходить через стек викликів, Web APIs, чергу задач і чергу мікрозадач. Натисніть «Крок», щоб почати.',
  node: 'Node.js: дивіться, як колбеки проходять фазами циклу подій, а між ними виконуються черги nextTick і промісів. Натисніть «Крок», щоб почати.',
};

const footnote = {
  timing: (t: SimTimings = SIM_DEFAULTS) =>
    `Це симулятор із віртуальним часом: fs.readFile триває ${t.readFileMs} мс, crypto.pbkdf2 ${t.pbkdf2Ms} мс, fetch ${t.fetchMs} мс, запуск Node.js ${SIM_DEFAULTS.nodeBootstrapMs} мс, одна ітерація циклу Node.js приблизно ${t.nodeIterationMs} мс, а запуск зупиняється після ${t.maxSteps} ${plural(t.maxSteps, 'кроку', 'кроків', 'кроків')}.`,
  supported:
    "Підтримується: `setTimeout/Interval`, `setImmediate`, `process.nextTick`, `Promise`, `async/await`, `queueMicrotask`, `requestAnimationFrame`, `fetch`, `require('fs'|'crypto'|'net')` і `blockFor(ms)` (імітує важку синхронну роботу). Не моделюються: `await` на верхньому рівні і кадри стека для стрілкових функцій.",
  infiniteLoop: `Код, що виконується довше за ${SIM_DEFAULTS.timeoutMs / 1000} с (наприклад, нескінченний цикл \`while\`), зупиняється.`,
  stackLimit: `Стек викликів вміщує ${SIM_DEFAULTS.maxStackFrames} ${plural(SIM_DEFAULTS.maxStackFrames, 'кадр', 'кадри', 'кадрів')}; ще один виклик викидає \`RangeError: Maximum call stack size exceeded\` (справжні рушії дозволяють близько 10 000).`,
};

export const ui: UiStrings = {
  toolbar,
  exampleGroups,
  editor,
  predict,
  walkthrough,
  panels,
  phases,
  phaseRing,
  stepKinds,
  clock,
  loopIndicator,
  intro,
  footnote,
};
