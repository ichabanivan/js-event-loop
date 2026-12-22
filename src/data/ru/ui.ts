// Все строки интерфейса визуализатора. Русский перевод src/data/ui.ts.
import { SIM_DEFAULTS, type SimTimings, type UiStrings } from '../ui.ts';

const plural = (n: number, one: string, few: string, many: string) => {
  const p = new Intl.PluralRules('ru').select(n);
  return p === 'one' ? one : p === 'few' ? few : many;
};

const toolbar = {
  example: { label: 'Пример', aria: 'Выбрать пример' },
  step: { label: 'Шаг', title: 'Шаг вперёд (→)', aria: 'Шаг вперёд' },
  back: { label: 'Назад', title: 'Шаг назад (←)', aria: 'Шаг назад' },
  play: { label: 'Пуск', title: 'Автопроигрывание (Пробел)', aria: 'Автопроигрывание' },
  pause: { label: 'Пауза', title: 'Пауза (Пробел)', aria: 'Пауза' },
  restart: { label: 'Сначала', title: 'К первому шагу (Home)', aria: 'Начать сначала' },
  edit: { label: 'Изменить', title: 'Редактировать код', aria: 'Редактировать код' },
  run: { label: 'Запустить', title: 'Запустить код (Ctrl/Cmd+Enter)', aria: 'Запустить код' },
  scrubber: { aria: 'Шаг', valueText: (step: number, total: number) => `Шаг ${step} из ${total}` },
  speed: { label: 'Скорость', aria: 'Скорость проигрывания', slow: 'Медленно', fast: 'Быстро' },
};

const exampleGroups = {
  basics: 'Основы',
  promises: 'Промисы и async/await',
  rendering: 'Долгие задачи и отрисовка',
  queues: 'nextTick, промисы и таймеры',
  phases: 'Фазы event loop',
  io: 'Пул потоков и голодание',
  together: 'Всё вместе',
  practice: 'Практика: угадайте вывод',
};

const editor = {
  aria: 'Редактор кода',
  leaveHint: 'Нажмите Esc, затем Tab, чтобы выйти из редактора',
  errorLine: (line: number) => `Проверьте строку ${line}: с неё код не читается`,
};

const predict = {
  title: 'Угадайте вывод',
  intro: 'Прежде чем шагать, щёлкните строки в том порядке, в котором они, по-вашему, напечатаются.',
  pool: 'Строки',
  yours: 'Ваш порядок',
  emptyYours: 'Щёлкните строку выше, чтобы поставить её первой',
  undo: 'Отменить',
  reset: 'Заново',
  reveal: 'Показать ответ',
  answer: 'Настоящий порядок',
  score: (right: number, total: number) =>
    right === total
      ? `Всё верно: ${total} из ${total}. Пройдите по шагам, чтобы понять почему.`
      : `На своём месте: ${right} из ${total}. Пройдите по шагам, чтобы понять почему.`,
  placeAria: (text: string) => `Поставить «${text}» следующей`,
  right: 'на месте',
  wrong: 'не на месте',
};

const walkthrough = {
  title: (example: string) => `Разбор: ${example}`,
  lead: 'Что происходит в этом примере, по порядку, и почему.',
};

const panels = {
  code: {
    title: 'Код',
    hintEditing: 'Нажмите «Запустить» или Ctrl/Cmd+Enter',
    hintRunning: 'Подсвечена выполняемая строка',
    line: (n: number) => `строка ${n}`,
  },
  console: {
    title: 'Консоль',
    empty: 'Пока пусто',
    source: {
      main: 'синхронно',
      micro: 'микрозадача',
      promise: 'промис',
      nextTick: 'nextTick',
      tasks: 'задача',
      raf: 'rAF',
      timers: 'timers',
      pending: 'pending',
      poll: 'poll',
      check: 'check',
      close: 'close',
    },
    sourceAria: (text: string, from: string) => `${text}, источник: ${from}`,
  },
  explain: {
    aria: 'Пояснение к шагу',
    next: (title: string) => `Следующий пример: ${title}`,
  },
  pseudocode: {
    title: 'Event loop в псевдокоде',
    subtitle: 'Подсвечено: что цикл делает сейчас и в какую очередь только что попал колбэк',
  },
  callStack: {
    title: 'Стек вызовов',
    subtitle: 'Один поток, одно дело за раз',
    empty: 'Стек вызовов пуст',
  },
  webApis: { title: 'Web APIs', subtitle: 'Таймеры и сеть работают вне JS-потока' },
  microtaskQueue: { title: 'Очередь микрозадач', subtitle: 'then / await / queueMicrotask: выполняются все' },
  taskQueue: {
    title: 'Очередь задач (макрозадачи)',
    subtitle: 'setTimeout, события, сеть: по ОДНОЙ за круг цикла',
  },
  render: {
    title: 'requestAnimationFrame → отрисовка',
    subtitle: 'Примерно каждые 16 мс при 60 Гц, если стек вызовов свободен',
    pipeline: 'Style → Layout → Paint',
  },
  nodeMain: { title: 'main', subtitle: 'Синхронный код модуля (до старта event loop)' },
  nodeMicrotasks: {
    title: 'Микрозадачи',
    subtitle: 'После КАЖДОГО колбэка любой фазы и после main',
    nextTick: '1. Очередь nextTick',
    promise: '2. Promise / queueMicrotask',
  },
  libuv: {
    title: 'libuv',
    subtitle: 'Пул потоков и ОС работают параллельно с JS',
    timersAndSockets: 'Таймеры (куча libuv) и сокеты (ОС)',
    threadPool: 'Пул потоков (fs, crypto, dns.lookup, zlib)',
    threadPoolSized: (size: number) =>
      `Пул потоков: ${size} ${plural(size, 'поток', 'потока', 'потоков')} (fs, crypto, dns.lookup, zlib)`,
    waiting: 'Ждут свободный поток',
    thread: (n: number) => `поток ${n}`,
    threadBusy: (n: number, info: string) => `поток ${n} · ${info}`,
    free: 'свободен',
    more: (n: number) => `ещё ${n}`,
  },
  emptyQueue: 'пусто',
};

const phases = [
  { id: 'timers', name: 'timers', desc: 'setTimeout / setInterval' },
  { id: 'pending', name: 'pending callbacks', desc: 'Отложенные системные ошибки (TCP)' },
  { id: 'idle', name: 'idle, prepare', desc: 'Внутренняя фаза libuv; JS не выполняется', internal: true },
  { id: 'poll', name: 'poll', desc: 'Колбэки I/O (fs, сеть); здесь event loop ждёт' },
  { id: 'check', name: 'check', desc: 'setImmediate' },
  { id: 'close', name: 'close callbacks', desc: "socket.on('close')" },
] as const;

const phaseRing = {
  aria: 'Фазы event loop в Node.js',
  iteration: (n: number) => `Итерация ${n}`,
  centerMain: 'main',
  centerIteration: 'итерация',
};

const stepKinds = {
  ready: 'готов',
  running: 'выполняется',
  sync: 'синхронно',
  micro: 'микрозадача',
  macro: 'макрозадача',
  io: 'I/O',
  render: 'отрисовка',
  phase: 'фаза цикла',
  idle: 'ожидание',
  done: 'готово',
  error: 'стоп',
};

const clock = {
  time: (ms: string, where?: string | null) => (where ? `t = ${ms} · ${where}` : `t = ${ms}`),
  main: 'main',
  iteration: (n: number) => `итерация ${n}`,
};

const loopIndicator = {
  stackBusy: 'Event loop ждёт: стек вызовов занят',
  idle: 'Event loop простаивает',
  checkingQueues: 'Event loop: стек вызовов пуст → проверяет очереди',
  done: 'Event loop: всё выполнено',
};

const intro = {
  running: 'Код выполняется…',
  browser:
    'Браузер: смотрите, как код проходит через стек вызовов, Web APIs, очередь задач и очередь микрозадач. Нажмите «Шаг», чтобы начать.',
  node: 'Node.js: смотрите, как колбэки проходят фазы event loop, а между ними выполняются очереди nextTick и промисов. Нажмите «Шаг», чтобы начать.',
};

const footnote = {
  timing: (t: SimTimings = SIM_DEFAULTS) =>
    `Это симулятор с виртуальным временем: fs.readFile длится ${t.readFileMs} мс, crypto.pbkdf2 — ${t.pbkdf2Ms} мс, fetch — ${t.fetchMs} мс, запуск Node.js — ${SIM_DEFAULTS.nodeBootstrapMs} мс, одна итерация цикла Node.js — около ${t.nodeIterationMs} мс, а прогон останавливается после ${t.maxSteps} ${plural(t.maxSteps, 'шага', 'шагов', 'шагов')}.`,
  supported:
    "Поддерживаются `setTimeout/Interval`, `setImmediate`, `process.nextTick`, `Promise`, `async/await`, `queueMicrotask`, `requestAnimationFrame`, `fetch`, `require('fs'|'crypto'|'net')` и `blockFor(ms)` (имитирует тяжёлую синхронную работу). Не моделируются: `await` на верхнем уровне и кадры стека для стрелочных функций.",
  infiniteLoop: `Код, который работает дольше ${SIM_DEFAULTS.timeoutMs / 1000} с (например, бесконечный цикл \`while\`), останавливается.`,
  stackLimit: `В стеке вызовов помещается ${SIM_DEFAULTS.maxStackFrames} ${plural(SIM_DEFAULTS.maxStackFrames, 'кадр', 'кадра', 'кадров')}; ещё один вызов бросает \`RangeError: Maximum call stack size exceeded\` (настоящие движки допускают около 10 000).`,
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
