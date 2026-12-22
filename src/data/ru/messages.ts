// Пояснения к шагам симулятора. Русский перевод src/data/messages.ts.
// Только `import type` из '../messages.ts': импорт значения создал бы цикл модулей.
import type { Messages, PhaseName } from '../messages.ts';

const plural = (n: number, one: string, few: string, many: string) => {
  const p = new Intl.PluralRules('ru').select(n);
  return p === 'one' ? one : p === 'few' ? few : many;
};

const PHASE_INFO = {
  timers: 'колбэки setTimeout/setInterval, чьё время истекло',
  pending: 'отложенные системные колбэки (например, ошибки TCP вроде ECONNREFUSED в некоторых системах)',
  poll: 'колбэки ввода-вывода (fs, сеть). Когда больше делать нечего, event loop ждёт здесь',
  check: 'колбэки setImmediate',
  close: "обработчики события 'close' (socket.on('close'))",
};

/** Названия фаз из документации Node.js, не переводятся. */
const PHASE_NAMES: Record<PhaseName, string> = {
  timers: 'timers',
  pending: 'pending callbacks',
  poll: 'poll',
  check: 'check',
  close: 'close callbacks',
};

export const messages: Messages = {
  frames: {
    call: (label: string) => `Вызов ${label} → новый кадр на вершине стека вызовов`,
    returned: (label: string | undefined, empty: boolean) =>
      `${label ?? 'Функция'} возвращает управление → кадр снимается со стека${empty ? '. Стек вызовов пуст' : ''}`,
    callbackDone: (label: string, empty: boolean) =>
      `"${label}" завершён → кадр снимается со стека${empty ? '. Стек вызовов пуст' : ''}`,
    mainFrame: { node: 'main (модуль)', browser: 'script (глобальный код)' },
  },
  program: {
    startNode:
      'Node.js запускает модуль: весь синхронный код выполняется на стеке вызовов до старта event loop',
    startBrowser: 'Браузер запускает скрипт: глобальный код — первая задача (макрозадача) на стеке вызовов',
    syncDone: 'Синхронный код закончился → стек вызовов пуст',
    loopStart:
      'Стартует event loop. Порядок фаз: timers → pending callbacks → (idle, prepare) → poll → check → close callbacks',
    codeError: (message: string) => `Ошибка в коде: ${message}`,
  },
  errors: {
    missingBrace: 'не найдена закрывающая скобка }',
    uncaughtNode: (error: string) =>
      `Необработанная ошибка: ${error}. В Node.js это роняет процесс (exit code 1)`,
    uncaughtBrowser: (error: string) =>
      `Необработанная ошибка: ${error}. Браузер пишет её в консоль, а event loop продолжает работу`,
    nodeOnlyApi: (name: string) => `${name} is not defined (это API Node.js, в браузерах его нет)`,
    browserOnlyApi: (name: string) => `${name} is not defined (в Node.js нет ${name})`,
    unknownModule: (name: string) => `Cannot find module '${name}' (симулятор поддерживает fs, crypto и net)`,
  },
  console: {
    log: (text: string) => `console.log выполняется синхронно → печатает "${text}"`,
  },
  microtasks: {
    drainBrowser:
      'Стек вызовов пуст → event loop выполняет все микрозадачи, пока очередь микрозадач не опустеет, включая добавленные по ходу',
    runBrowser: (label: string) => `Микрозадача "${label}" → на стек вызовов`,
    drainNode:
      'Колбэк закончился → Node опустошает микрозадачи: сначала всю очередь nextTick, затем всю очередь промисов',
    runNextTick: (label: string) =>
      `process.nextTick: "${label}" → на стек вызовов (колбэки nextTick идут первыми)`,
    runPromise: (label: string) => `Микрозадача промиса: "${label}" → на стек вызовов`,
    queueMicrotask: 'queueMicrotask → колбэк сразу попадает в очередь микрозадач (ту же, что и у промисов)',
    nextTickQueued: (insidePromise: boolean) =>
      insidePromise
        ? 'process.nextTick → очередь nextTick. Его поставили из колбэка промиса, поэтому он ждёт, пока опустеет очередь промисов'
        : 'process.nextTick → очередь nextTick. Выполнится, как только закончится текущий колбэк, до колбэков промисов',
  },
  promises: {
    allItemLabel: 'Promise.all: элемент готов',
    raceLabel: 'Promise.race',
    noHandler: '(без обработчика)',
    thenableLabel: 'resolve(thenable): лишний тик',
    passThroughLabel: (label: string, fulfilled: boolean) =>
      `${label} (пробрасывает ${fulfilled ? 'значение' : 'ошибку'})`,
    awaitContinuationLabel: (fn: string) => `${fn}: продолжение после await`,
    registerPending: (method: string) =>
      `.${method}() регистрирует обработчик. Промис ещё в состоянии pending, поэтому обработчик ждёт и в очередь пока ничего не попадает`,
    registerSettled: (method: string, fulfilled: boolean) =>
      `.${method}() на уже ${fulfilled ? 'выполненном' : 'отклонённом'} промисе → обработчик сразу попадает в очередь микрозадач`,
    settled: (fulfilled: boolean, handlers: number) =>
      `Промис ${fulfilled ? 'выполнен' : 'отклонён'} → ${handlers} ${plural(handlers, 'обработчик уходит', 'обработчика уходят', 'обработчиков уходят')} в очередь микрозадач`,
    thenable:
      'Промис разрешён другим промисом (thenable) → спецификация добавляет две лишние микрозадачи, чтобы «распаковать» его',
    await: (fn: string) =>
      `await → ${fn} встаёт на паузу и уходит со стека вызовов. Продолжение функции станет микрозадачей, когда ожидаемое значение будет готово`,
  },
  timers: {
    remaining: (ms: number) => (ms > 0 ? `ещё ${ms} мс` : 'истёк'),
    registeredNode: (api: string, ms: number, requested: unknown) => {
      const coerced = Number(requested) !== ms;
      const note = coerced
        ? ` (Node превращает ${requested === undefined ? 'пустую задержку' : String(requested)} в ${ms} мс)`
        : '';
      return `${api}: таймер зарегистрирован в libuv на ${ms} мс${note}. Колбэк выполнится в фазе timers, не раньше чем через ${ms} мс`;
    },
    registeredBrowser: (api: string, ms: number, clampedByNesting: boolean) =>
      `${api}: браузер запускает таймер в Web APIs на ${ms} мс${clampedByNesting ? ' (вложенность > 5 → минимум 4 мс)' : ''}. Это минимальная задержка: когда она истечёт, колбэк лишь встанет в очередь задач`,
    expiredNode: (ms: number) => `Таймер на ${ms} мс истёк → колбэк ждёт в очереди фазы timers`,
    expiredBrowser: (ms: number) =>
      `Таймер на ${ms} мс истёк → Web APIs кладут колбэк в очередь задач (макрозадачи)`,
  },
  network: {
    fetchInfo: (ms: number) => `сеть: ещё ${ms} мс`,
    netInfo: (ms: number) => `соединение… ${ms} мс`,
    fetchStart: (node: boolean, ms: number) =>
      `fetch: запрос уходит в сеть (${node ? 'libuv/undici' : 'Web APIs'}), примерно на ${ms} мс. Сразу возвращается промис в состоянии pending`,
    fetchResponseLabel: (url: string) => `ответ fetch ${url}`,
    fetchResponse: (node: boolean) =>
      `Пришёл ответ сети → задача "разрешить промис fetch" уходит в ${node ? 'очередь poll' : 'очередь задач'}`,
    connRefused:
      'Соединение отклонено (ECONNREFUSED) → в некоторых системах ОС сообщает об этой ошибке с задержкой, поэтому её колбэк откладывается в фазу pending callbacks',
    socketClose: "Сокет закрывается → его обработчики 'close' попадают в фазу close callbacks",
    netConnect:
      'net.connect: ОС открывает неблокирующий TCP-сокет; само соединение не использует пул потоков. (Настоящий Node.js сначала разрешает имя хоста, например localhost, через dns.lookup в пуле потоков; симулятор этот шаг пропускает.)',
  },
  threadPool: {
    workerInfo: (msLeft: number) => `${msLeft} мс`,
    callbackLabel: (api: string, fn: string) => `колбэк ${api}: ${fn}`,
    fileContents: (path: string) => `<содержимое ${path}>`,
    submitted: (label: string, thread: number, size: number, ms: number) =>
      `${label}: работа уходит в пул потоков libuv (поток ${thread} из ${size}), примерно на ${ms} мс. JS-поток не ждёт`,
    allBusy: (label: string, size: number) =>
      `${label}: ${size === 1 ? 'единственный поток занят' : `все ${size} ${plural(size, 'поток', 'потока', 'потоков')} заняты`} → задача ждёт свободный поток (UV_THREADPOOL_SIZE)`,
    done: (label: string, next?: string) =>
      `Поток пула закончил "${label}" → колбэк уходит в очередь фазы poll${next ? `; освободившийся поток берёт "${next}"` : ''}`,
  },
  browserLoop: {
    task: (label: string) =>
      `Стек вызовов пуст, микрозадач нет → event loop берёт одну задачу из очереди задач: "${label}"`,
    idle: (until: number) => `Очереди и стек вызовов пусты. Event loop простаивает до t = ${until} мс`,
    done: 'Готово: стек вызовов, Web APIs и все очереди пусты',
  },
  render: {
    rafQueued: (frameAt: number) =>
      `requestAnimationFrame → колбэк выполнится перед отрисовкой следующего кадра (примерно каждые 16 мс при 60 Гц; следующий кадр при t = ${frameAt} мс)`,
    frameDue: (at: number) =>
      `Пора рисовать кадр (t = ${at} мс). Перед отрисовкой выполняются все колбэки requestAnimationFrame, накопленные к этому моменту`,
    runRaf: (label: string) => `rAF-колбэк "${label}" → на стек вызовов`,
    paint:
      'Style → Layout → Paint: браузер перерисовывает страницу. Пока стек вызовов занят, этот шаг невозможен, поэтому долгий JS «замораживает» интерфейс',
  },
  blocking: {
    start: (ms: number) =>
      `Тяжёлая синхронная работа на ${ms} мс. Стек вызовов занят → event loop заблокирован, ни один колбэк не может выполниться`,
    end: (ms: number) =>
      `Прошло ${ms} мс, работа закончена. Всё, что стало готово за это время, ждёт в очередях`,
  },
  nodeLoop: {
    immediateQueued: (inCheckPhase: boolean) =>
      inCheckPhase
        ? 'setImmediate внутри фазы check → колбэк попадёт в фазу check СЛЕДУЮЩЕЙ итерации (поэтому рекурсивный setImmediate не блокирует event loop)'
        : 'setImmediate → колбэк уходит в очередь фазы check (выполнится сразу после фазы poll)',
    enterPhase: (iteration: number, phase: PhaseName, queued: number) =>
      `Итерация ${iteration}, фаза ${PHASE_NAMES[phase]}: ${PHASE_INFO[phase]}. ${queued ? `В очереди: ${queued}` : 'Очередь пуста → идём дальше'}`,
    runInPhase: (phase: PhaseName, label: string) =>
      `Фаза ${PHASE_NAMES[phase]}: "${label}" → на стек вызовов`,
    pollWaitIo: (until: number) =>
      `poll: колбэков нет и setImmediate не ждут → event loop блокируется в poll и ждёт завершения I/O (до t = ${until} мс)`,
    pollWaitTimer: (until: number) =>
      `poll: делать нечего → event loop ждёт здесь до ближайшего таймера (t = ${until} мс), а потом идёт по кругу в timers`,
    done: 'Нет активных таймеров, I/O и колбэков → event loop останавливается, процесс Node.js завершается',
  },
  stop: {
    stepLimit: (maxSteps: number) =>
      `Остановлено после ${maxSteps} ${plural(maxSteps, 'шага', 'шагов', 'шагов')}: достигнут лимит шагов симулятора. Если очереди никогда не пустеют (бесконечные микрозадачи или вызовы nextTick), event loop «голодает», и настоящая вкладка или процесс здесь бы зависли`,
    timeout: (seconds: number) =>
      `Ваш код выполнялся дольше ${seconds} с и не закончился, поэтому его остановили. Проверьте, нет ли бесконечного цикла.`,
  },
  PHASE_INFO,
  PHASE_NAMES,
};
