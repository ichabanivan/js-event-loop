// Ukrainian step explanations. Same shape as ../messages.ts (type-only import: avoids a runtime cycle).
import type { Messages, PhaseName } from '../messages.ts';

const plural = (n: number, one: string, few: string, many: string) => {
  const p = new Intl.PluralRules('uk').select(n);
  return p === 'one' ? one : p === 'few' ? few : many;
};

const frames = {
  call: (label: string) => `Викликано ${label} → новий кадр лягає на вершину стеку викликів`,
  returned: (label: string | undefined, empty: boolean) =>
    `${label ?? 'Функція'} повертає значення → її кадр залишає стек викликів${empty ? '. Стек викликів порожній' : ''}`,
  callbackDone: (label: string, empty: boolean) =>
    `"${label}" завершився → його кадр залишає стек викликів${empty ? '. Стек викликів порожній' : ''}`,
  mainFrame: { node: 'main (модуль)', browser: 'script (глобальний код)' },
};

const program = {
  startNode:
    'Node.js виконує модуль: увесь синхронний код виконується в стеку викликів ДО старту циклу подій',
  startBrowser: 'Браузер виконує скрипт: глобальний код — це перша задача (макрозадача) у стеку викликів',
  syncDone: 'Синхронний код виконано → стек викликів порожній',
  loopStart:
    'Стартує цикл подій. Порядок фаз: timers → pending callbacks → (idle, prepare) → poll → check → close callbacks',
  codeError: (message: string) => `Помилка у вашому коді: ${message}`,
};

const errors = {
  missingBrace: 'бракує закривної дужки }',
  uncaughtNode: (error: string) =>
    `Неперехоплена помилка: ${error}. У Node.js це аварійно завершує процес (код виходу 1)`,
  uncaughtBrowser: (error: string) =>
    `Неперехоплена помилка: ${error}. Браузер виводить її в консоль, а цикл подій працює далі`,
  nodeOnlyApi: (name: string) => `${name} is not defined (це API Node.js; у браузерах його немає)`,
  browserOnlyApi: (name: string) => `${name} is not defined (у Node.js немає ${name})`,
  unknownModule: (name: string) => `Cannot find module '${name}' (симулятор підтримує fs, crypto і net)`,
};

const console_ = {
  log: (text: string) => `console.log виконується синхронно → виводить "${text}"`,
};

const microtasks = {
  drainBrowser:
    'Стек викликів порожній → цикл подій виконує ВСІ мікрозадачі, доки черга мікрозадач не спорожніє, включно з доданими по ходу',
  runBrowser: (label: string) => `Мікрозадача "${label}" → у стек викликів`,
  drainNode:
    'Колбек завершився → Node спорожнює мікрозадачі: спершу ВСЮ чергу nextTick, потім ВСЮ чергу промісів',
  runNextTick: (label: string) =>
    `process.nextTick: "${label}" → у стек викликів (колбеки nextTick ідуть першими)`,
  runPromise: (label: string) => `Мікрозадача проміса: "${label}" → у стек викликів`,
  queueMicrotask: 'queueMicrotask → колбек іде одразу в чергу мікрозадач (ту саму, що й у промісів)',
  nextTickQueued: (insidePromise: boolean) =>
    insidePromise
      ? 'process.nextTick → черга nextTick. Його поставлено в чергу з колбека проміса, тож він чекає, доки спорожніє черга промісів'
      : 'process.nextTick → черга nextTick. Він виконається, щойно завершиться поточний колбек, ДО колбеків промісів',
};

const promises = {
  allItemLabel: 'Promise.all: елемент готовий',
  raceLabel: 'Promise.race',
  noHandler: '(без обробника)',
  thenableLabel: 'resolve(thenable): зайвий такт',
  passThroughLabel: (label: string, fulfilled: boolean) =>
    `${label} (передає ${fulfilled ? 'значення' : 'помилку'} далі)`,
  awaitContinuationLabel: (fn: string) => `${fn}: продовження після await`,
  registerPending: (method: string) =>
    `.${method}() реєструє обробник. Проміс ще в очікуванні (pending), тож обробник чекає й нічого не стає в чергу`,
  registerSettled: (method: string, fulfilled: boolean) =>
    `.${method}() на вже ${fulfilled ? 'виконаному' : 'відхиленому'} промісі → обробник іде одразу в чергу мікрозадач`,
  settled: (fulfilled: boolean, handlers: number) =>
    `Проміс ${fulfilled ? 'виконано' : 'відхилено'} → ${handlers} ${plural(handlers, 'обробник іде', 'обробники йдуть', 'обробників іде')} у чергу мікрозадач`,
  thenable:
    'Проміс виконано іншим промісом (thenable) → специфікація додає дві зайві мікрозадачі, щоб його розгорнути',
  await: (fn: string) =>
    `await → ${fn} призупиняється й залишає стек викликів. Її продовження стане мікрозадачею, щойно очікуване значення буде готове`,
};

const timers = {
  remaining: (ms: number) => (ms > 0 ? `лишилось ${ms} мс` : 'спрацював'),
  registeredNode: (api: string, ms: number, requested: unknown) => {
    const coerced = Number(requested) !== ms;
    const note = coerced
      ? ` (Node перетворює ${requested === undefined ? 'порожню затримку' : String(requested)} на ${ms} мс)`
      : '';
    return `${api}: таймер зареєстровано в libuv на ${ms} мс${note}. Колбек виконається у фазі timers, не раніше ніж через ${ms} мс`;
  },
  registeredBrowser: (api: string, ms: number, clampedByNesting: boolean) =>
    `${api}: браузер запускає таймер у Web APIs на ${ms} мс${clampedByNesting ? ' (рівень вкладеності > 5 → щонайменше 4 мс)' : ''}. Це мінімальна затримка: коли вона мине, колбек лише стає в чергу задач`,
  expiredNode: (ms: number) => `Таймер на ${ms} мс спрацював → його колбек чекає в черзі фази timers`,
  expiredBrowser: (ms: number) =>
    `Таймер на ${ms} мс спрацював → Web APIs ставлять його колбек у чергу задач (макрозадач)`,
};

const network = {
  fetchInfo: (ms: number) => `мережа: лишилось ${ms} мс`,
  netInfo: (ms: number) => `з’єднання… ${ms} мс`,
  fetchStart: (node: boolean, ms: number) =>
    `fetch: запит іде в мережу (${node ? 'libuv/undici' : 'Web APIs'}), приблизно ${ms} мс. Одразу повертається проміс в очікуванні`,
  fetchResponseLabel: (url: string) => `відповідь fetch ${url}`,
  fetchResponse: (node: boolean) =>
    `Надійшла відповідь мережі → задача "виконати проміс fetch" іде в ${node ? 'чергу poll' : 'чергу задач'}`,
  connRefused:
    'З’єднання відхилено (ECONNREFUSED) → на деяких системах ОС повідомляє про цю помилку із запізненням, тож її колбек відкладається до фази pending callbacks',
  socketClose: "Сокет закривається → його обробники 'close' ідуть у фазу close callbacks",
  netConnect:
    'net.connect: ОС відкриває неблокувальний TCP-сокет; саме з’єднання не використовує пул потоків. (Справжній Node.js спершу розв’язує ім’я хоста, як-от localhost, через dns.lookup у пулі потоків; симулятор цей крок пропускає.)',
};

const threadPool = {
  workerInfo: (msLeft: number) => `${msLeft} мс`,
  callbackLabel: (api: string, fn: string) => `колбек ${api}: ${fn}`,
  fileContents: (path: string) => `<вміст ${path}>`,
  submitted: (label: string, thread: number, size: number, ms: number) =>
    `${label}: робота йде в пул потоків libuv (потік ${thread} з ${size}), приблизно ${ms} мс. Потік JS не чекає`,
  allBusy: (label: string, size: number) =>
    `${label}: ${size === 1 ? 'єдиний потік зайнятий' : `усі ${size} ${plural(size, 'потік', 'потоки', 'потоків')} зайняті`} → завдання чекає на вільний потік (UV_THREADPOOL_SIZE)`,
  done: (label: string, next?: string) =>
    `Потік пулу завершив "${label}" → його колбек іде в чергу фази poll${next ? `; звільнений потік бере "${next}"` : ''}`,
};

const browserLoop = {
  task: (label: string) =>
    `Стек викликів порожній і мікрозадач немає → цикл подій бере ОДНУ задачу з черги задач: "${label}"`,
  idle: (until: number) => `Черги й стек викликів порожні. Цикл подій простоює до t = ${until} мс`,
  done: 'Готово: стек викликів, Web APIs і всі черги порожні',
};

const render = {
  rafQueued: (frameAt: number) =>
    `requestAnimationFrame → колбек виконається перед відмальовуванням наступного кадру (приблизно кожні 16 мс при 60 Гц; наступний кадр при t = ${frameAt} мс)`,
  frameDue: (at: number) =>
    `Час відмалювати кадр (t = ${at} мс). Перед відмальовуванням виконуються ВСІ колбеки requestAnimationFrame, що вже стоять у черзі`,
  runRaf: (label: string) => `Колбек rAF "${label}" → у стек викликів`,
  paint:
    'Style → Layout → Paint: браузер перемальовує сторінку. Цей крок неможливий, поки стек викликів зайнятий, тому довгий JS заморожує інтерфейс',
};

const blocking = {
  start: (ms: number) =>
    `Важка синхронна робота на ${ms} мс. Стек викликів зайнятий → цикл подій заблоковано, і жоден колбек не може виконатися`,
  end: (ms: number) => `Минуло ${ms} мс, роботу виконано. Усе, що стало готовим за цей час, чекає в чергах`,
};

const PHASE_INFO = {
  timers: 'колбеки setTimeout/setInterval, час яких настав',
  pending: 'відкладені системні колбеки (наприклад, помилки TCP, як-от ECONNREFUSED на деяких системах)',
  poll: 'колбеки вводу-виводу (fs, мережа). Коли більше нічого робити, цикл подій чекає тут',
  check: 'колбеки setImmediate',
  close: "обробники події 'close' (socket.on('close'))",
};

// Phase names stay as in the Node.js docs.
const PHASE_NAMES: Record<PhaseName, string> = {
  timers: 'timers',
  pending: 'pending callbacks',
  poll: 'poll',
  check: 'check',
  close: 'close callbacks',
};

const nodeLoop = {
  immediateQueued: (inCheckPhase: boolean) =>
    inCheckPhase
      ? 'setImmediate усередині фази check → колбек іде у фазу check НАСТУПНОЇ ітерації (тому рекурсивний setImmediate не блокує цикл подій)'
      : 'setImmediate → колбек іде в чергу фази check (вона виконується одразу після фази poll)',
  enterPhase: (iteration: number, phase: PhaseName, queued: number) =>
    `Ітерація ${iteration}, фаза ${PHASE_NAMES[phase]}: ${PHASE_INFO[phase]}. ${queued ? `У черзі: ${queued}` : 'Черга порожня → далі'}`,
  runInPhase: (phase: PhaseName, label: string) => `Фаза ${PHASE_NAMES[phase]}: "${label}" → у стек викликів`,
  pollWaitIo: (until: number) =>
    `poll: немає колбеків і відкладених setImmediate → цикл подій блокується в poll і чекає на завершення вводу-виводу (до t = ${until} мс)`,
  pollWaitTimer: (until: number) =>
    `poll: робити нічого → цикл подій чекає тут до найближчого таймера (t = ${until} мс), а потім повертається до timers`,
  done: 'Не лишилося активних таймерів, вводу-виводу чи колбеків → цикл подій зупиняється, і процес Node.js завершується',
};

const stop = {
  stepLimit: (maxSteps: number) =>
    `Зупинено після ${maxSteps} ${plural(maxSteps, 'кроку', 'кроків', 'кроків')}: досягнуто ліміту кроків симулятора. Якщо черги ніколи не спорожніють (нескінченні мікрозадачі чи виклики nextTick), цикл подій голодує, і справжня вкладка чи процес тут зависли б`,
  timeout: (seconds: number) =>
    `Ваш код виконувався понад ${seconds} с і не завершився, тому його зупинено. Перевірте, чи немає нескінченного циклу.`,
};

export const messages: Messages = {
  frames,
  program,
  errors,
  console: console_,
  microtasks,
  promises,
  timers,
  network,
  threadPool,
  browserLoop,
  render,
  blocking,
  nodeLoop,
  stop,
  PHASE_INFO,
  PHASE_NAMES,
};
