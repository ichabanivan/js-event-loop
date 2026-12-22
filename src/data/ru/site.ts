// Название сайта, мета и OG-тексты страниц, текст главной. Русский перевод src/data/site.ts.
import type { SiteStrings } from '../site.ts';
import { ui } from './ui.ts';

const g = ui.exampleGroups;

const site = {
  name: 'Визуализатор Event Loop',
  shortName: 'Event Loop',
  locale: 'ru_RU',
  lang: 'ru',
  credit:
    'Несколько примеров взяты из книги «Distributed Systems with Node.js» Томаса Хантера II (Thomas Hunter II).',
  schema: {
    inLanguage: 'ru',
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Любая (веб-браузер)',
    learningResourceType: 'интерактивная визуализация',
    teaches: 'Event loop JavaScript в браузере и Node.js',
  },
};

const pages = {
  '/': {
    title: 'Визуализатор Event Loop: JavaScript в браузере и Node.js',
    description:
      'Выполняйте JavaScript по шагам и смотрите, как работает event loop: стек вызовов, очереди задач и микрозадач, фазы Node.js, nextTick и пул потоков libuv.',
    ogTitle: 'Визуализатор Event Loop',
    ogDescription: 'Event loop JavaScript шаг за шагом, в браузере и в Node.js.',
  },
  '/browser/': {
    title: 'Event loop в браузере: стек вызовов, задачи и микрозадачи',
    description:
      'Смотрите, как JavaScript выполняется в браузере по шагам: стек вызовов, Web APIs, очередь задач, очередь микрозадач, requestAnimationFrame и отрисовка.',
    ogTitle: 'Event loop в браузере: визуализатор',
    ogDescription: 'setTimeout, промисы, async/await и requestAnimationFrame в браузере, шаг за шагом.',
  },
  '/node/': {
    title: 'Event loop в Node.js: фазы, nextTick и пул потоков',
    description:
      'Смотрите, как Node.js выполняет код по шагам: фазы event loop, очереди nextTick и промисов, setImmediate и пул потоков libuv.',
    ogTitle: 'Event loop в Node.js: визуализатор',
    ogDescription: 'Таймеры, setImmediate, process.nextTick, промисы и I/O в Node.js, шаг за шагом.',
  },
  '/theory/': {
    title: 'Как работает асинхронный JavaScript: стек вызовов, куча, очереди и event loop',
    description:
      'Иллюстрированное руководство по асинхронному JavaScript: один поток, стек вызовов и его переполнение, куча, очереди, колбэки, промисы, async/await, таймеры, event loop в браузере и в Node.js, Web Workers.',
    ogTitle: 'Как работает асинхронный JavaScript',
    ogDescription: 'Потоки, стек, куча, очереди, промисы и event loop, нарисованные шаг за шагом.',
  },
  '/404': {
    title: 'Страница не найдена | Визуализатор Event Loop',
    description: 'Такой страницы нет. Откройте визуализатор event loop для браузера или Node.js.',
    ogTitle: 'Страница не найдена',
    ogDescription: 'Такой страницы нет.',
  },
};

const nav = {
  home: 'Главная',
  browser: 'Браузер',
  node: 'Node.js',
  theory: 'Теория',
  skipToContent: 'Перейти к содержимому',
  themeToggle: 'Тёмная тема',
  language: 'Язык',
};

const notFound = {
  heading: 'Страница не найдена',
  body: 'Страницы, которую вы ищете, нет. Попробуйте один из визуализаторов:',
  links: { browser: 'Визуализатор для браузера', node: 'Визуализатор для Node.js', home: 'На главную' },
};

const home = {
  heading: 'Посмотрите на event loop в JavaScript, шаг за шагом',
  lead: 'Пошаговый визуализатор event loop в браузере и в Node.js.',
  cta: {
    browser: 'Открыть визуализатор для браузера',
    node: 'Открыть визуализатор для Node.js',
    theory: 'Читать теорию с иллюстрациями',
  },
  demo: {
    aria: 'Анимированный пример: колбэк таймера и колбэк промиса ждут в своих очередях, пока сначала выполняется синхронный код, поэтому консоль печатает sync, micro, task.',
    code: [
      "setTimeout(() => log('task'), 0);",
      "Promise.resolve().then(() => log('micro'));",
      "log('sync');",
    ],
    boxes: { stack: 'Стек вызовов', micro: 'Микрозадачи', tasks: 'Задачи' },
    console: 'Консоль',
    chips: { task: "log('task')", micro: "log('micro')", sync: "log('sync')" },
    output: { task: 'task', micro: 'micro', sync: 'sync' },
  },
  sections: [
    {
      heading: 'Какую задачу решает event loop?',
      paragraphs: [
        'JavaScript выполняет ваш код в одном потоке с одним стеком вызовов, то есть делает одно дело за раз. Но веб-страница должна реагировать на клики, ждать сеть и перерисовываться, а сервер на Node.js — обслуживать много соединений одновременно. Это возможно благодаря event loop. Медленная работа — таймеры, сетевые запросы, чтение файлов — идёт вне JS-потока. Когда она заканчивается, её колбэк встаёт в очередь, и event loop переносит его на стек вызовов, как только стек опустеет. Пока стек занят, ничего другого выполниться не может.',
      ],
    },
    {
      heading: 'Браузер и Node.js',
      paragraphs: [
        'В браузере каждый круг event loop берёт из очереди задач одну задачу (макрозадачу), например колбэк `setTimeout` или событие, а затем выполняет все микрозадачи: колбэки промисов, код после `await` и `queueMicrotask`. Когда пора рисовать кадр, выполняются колбэки `requestAnimationFrame`, и браузер отрисовывает страницу.',
        'Node.js строит свой event loop на libuv и делит каждую итерацию на фазы: timers, pending callbacks, idle и prepare, poll, check и close callbacks. У каждой фазы своя очередь. После каждого колбэка Node.js опустошает очередь nextTick, а затем очередь промисов. Работа с файловой системой, crypto, `dns.lookup` и zlib идёт в пуле потоков libuv, в котором по умолчанию 4 потока.',
      ],
    },
    {
      heading: 'Что показывает визуализатор',
      paragraphs: [
        'Каждый визуализатор выполняет пример в симуляторе с виртуальным временем. Вы видите стек вызовов, очереди, Web APIs или пул потоков libuv и консоль, а каждый шаг объясняет, что сейчас произошло и почему. Для нескольких примеров вывод симулятора сверен с настоящим Node.js.',
      ],
    },
    {
      heading: 'Как с ним учиться',
      paragraphs: [
        `Проходите примеры по порядку. В браузере: «${g.basics}», затем «${g.promises}», затем «${g.rendering}». Потом Node.js: «${g.queues}», «${g.phases}» и «${g.io}». На каждой странице есть ещё «${g.together}» — один скрипт, в котором сразу все виды работы, — и «${g.practice}»: задачки для самопроверки. Когда прогон закончится, кнопка «Следующий пример» поведёт дальше.`,
        'Прежде чем шагать, попробуйте «Угадайте вывод»: расставьте строки консоли в ожидаемом порядке и проверьте себя. Потом нажимайте «Шаг» (→) или «Назад» (←), или «Пуск» (Пробел), и читайте, почему происходит каждый шаг. Каждая строка консоли помечена очередью или фазой, из которой её напечатали. Нажмите «Изменить», чтобы поменять код или написать свой, а затем «Запустить» (Ctrl/Cmd+Enter).',
      ],
    },
  ],
} as const;

export const siteText: SiteStrings = { site, pages, nav, notFound, home };
