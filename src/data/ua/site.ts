// Ukrainian site name, page meta and the intro page copy. Same shape as ../site.ts.
import type { SiteStrings } from '../site.ts';
import { ui } from './ui.ts';

const g = ui.exampleGroups;

const site: SiteStrings['site'] = {
  name: 'Візуалізатор циклу подій',
  shortName: 'Event Loop',
  locale: 'uk_UA',
  lang: 'uk',
  credit: 'Кілька прикладів узято з книги Thomas Hunter II «Distributed Systems with Node.js».',
  schema: {
    inLanguage: 'uk',
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Будь-яка (веббраузер)',
    learningResourceType: 'інтерактивна візуалізація',
    teaches: 'Цикл подій JavaScript у браузерах і Node.js',
  },
};

const pages: SiteStrings['pages'] = {
  '/': {
    title: 'Візуалізатор циклу подій: JavaScript у браузері та Node.js',
    description:
      'Виконуйте код JavaScript крок за кроком і дивіться, як працює цикл подій: стек викликів, черги задач і мікрозадач, фази Node.js, nextTick і пул потоків libuv.',
    ogTitle: 'Візуалізатор циклу подій',
    ogDescription: 'Цикл подій JavaScript крок за кроком: у браузері та в Node.js.',
  },
  '/browser/': {
    title: 'Цикл подій у браузері: стек викликів, задачі та мікрозадачі',
    description:
      'Дивіться, як JavaScript у браузері виконується крок за кроком: стек викликів, Web APIs, черга задач, черга мікрозадач, requestAnimationFrame і рендеринг.',
    ogTitle: 'Візуалізатор циклу подій у браузері',
    ogDescription: 'setTimeout, проміси, async/await і requestAnimationFrame у браузері крок за кроком.',
  },
  '/node/': {
    title: 'Цикл подій Node.js: фази, nextTick і пул потоків',
    description:
      'Дивіться, як Node.js виконує код крок за кроком: фази циклу подій, черги nextTick і промісів, setImmediate і пул потоків libuv.',
    ogTitle: 'Візуалізатор циклу подій Node.js',
    ogDescription: 'Таймери, setImmediate, process.nextTick, проміси та ввід-вивід у Node.js крок за кроком.',
  },
  '/theory/': {
    title: 'Як працює асинхронний JavaScript: стек викликів, купа, черги та цикл подій',
    description:
      'Ілюстрований посібник з асинхронного JavaScript: один потік, стек викликів і переповнення стеку, купа, черги, колбеки, проміси, async/await, таймери, цикли подій браузера та Node.js і Web Workers.',
    ogTitle: 'Як працює асинхронний JavaScript',
    ogDescription: 'Потоки, стек, купа, черги, проміси та цикл подій, намальовані крок за кроком.',
  },
  '/404': {
    title: 'Сторінку не знайдено | Візуалізатор циклу подій',
    description: 'Такої сторінки не існує. Відкрийте візуалізатор циклу подій для браузера або Node.js.',
    ogTitle: 'Сторінку не знайдено',
    ogDescription: 'Такої сторінки не існує.',
  },
};

const nav: SiteStrings['nav'] = {
  home: 'Головна',
  browser: 'Браузер',
  node: 'Node.js',
  theory: 'Теорія',
  skipToContent: 'Перейти до вмісту',
  themeToggle: 'Темна тема',
  language: 'Мова',
};

const notFound: SiteStrings['notFound'] = {
  heading: 'Сторінку не знайдено',
  body: 'Сторінки, яку ви шукаєте, не існує. Спробуйте один із візуалізаторів:',
  links: { browser: 'Візуалізатор для браузера', node: 'Візуалізатор для Node.js', home: 'На головну' },
};

const home: SiteStrings['home'] = {
  heading: 'Цикл подій JavaScript, крок за кроком',
  lead: 'Покроковий візуалізатор циклу подій у браузері та в Node.js.',
  cta: {
    browser: 'Відкрити візуалізатор для браузера',
    node: 'Відкрити візуалізатор для Node.js',
    theory: 'Читати ілюстровану теорію',
  },
  demo: {
    aria: 'Анімований приклад: колбек таймера й колбек проміса чекають у своїх чергах, поки спершу виконується синхронний код, тому консоль виводить sync, micro, task.',
    code: [
      "setTimeout(() => log('task'), 0);",
      "Promise.resolve().then(() => log('micro'));",
      "log('sync');",
    ],
    boxes: { stack: 'Стек викликів', micro: 'Мікрозадачі', tasks: 'Задачі' },
    console: 'Консоль',
    chips: { task: "log('task')", micro: "log('micro')", sync: "log('sync')" },
    output: { task: 'task', micro: 'micro', sync: 'sync' },
  },
  sections: [
    {
      heading: 'Яку проблему розв’язує цикл подій?',
      paragraphs: [
        'JavaScript виконує ваш код в одному потоці з одним стеком викликів, тож робить лише одну справу за раз. Проте вебсторінка має реагувати на кліки, чекати на мережу й перемальовуватися, а сервер на Node.js — обслуговувати багато з’єднань одночасно. Це можливо завдяки циклу подій. Повільна робота, як-от таймери, мережеві запити й читання файлів, відбувається поза потоком JS. Коли вона завершується, її колбек стає в чергу, а цикл подій переносить цей колбек у стек викликів, щойно стек звільниться. Поки стек зайнятий, ніщо інше виконатися не може.',
      ],
    },
    {
      heading: 'Браузер і Node.js',
      paragraphs: [
        'У браузері кожен оберт циклу подій бере одну задачу (макрозадачу) з черги задач, наприклад колбек `setTimeout` або подію, а потім виконує всі мікрозадачі: колбеки промісів, код після `await` і `queueMicrotask`. Коли настає час кадру, виконуються колбеки `requestAnimationFrame`, і браузер відмальовує сторінку.',
        'Node.js будує свій цикл подій на libuv і ділить кожну ітерацію на фази: timers, pending callbacks, idle і prepare, poll, check та close callbacks. Кожна фаза має власну чергу. Після кожного колбека Node.js спорожнює чергу nextTick, а потім чергу промісів. Робота з файловою системою, crypto, `dns.lookup` і zlib виконується в пулі потоків libuv, де за замовчуванням 4 потоки.',
      ],
    },
    {
      heading: 'Що показує візуалізатор',
      paragraphs: [
        'Кожен візуалізатор запускає приклад у симуляторі з віртуальним часом. Ви бачите стек викликів, черги, Web APIs або пул потоків libuv і консоль, а кожен крок пояснює, що щойно сталося і чому. Для кількох прикладів вивід симулятора звірено зі справжнім Node.js.',
      ],
    },
    {
      heading: 'Як навчатися з ним',
      paragraphs: [
        `Проходьте приклади за порядком. У браузері: «${g.basics}», потім «${g.promises}», потім «${g.rendering}». Далі Node.js: «${g.queues}», «${g.phases}» і «${g.io}». На кожній сторінці є також «${g.together}» — один скрипт, що використовує всі види роботи одночасно, — і «${g.practice}»: задачки для самоперевірки. Коли запуск завершиться, кнопка «Наступний приклад» поведе далі.`,
        'Перш ніж крокувати, спробуйте «Вгадайте вивід»: розставте рядки консолі в очікуваному порядку, а потім перевірте. Далі натискайте «Крок» (→) чи «Назад» (←) або «Пуск» (Пробіл) і читайте, чому відбувається кожен крок. Кожен рядок консолі позначено чергою чи фазою, яка його вивела. Натисніть «Змінити», щоб змінити код або написати свій, а потім «Запустити» (Ctrl/Cmd+Enter).',
      ],
    },
  ],
};

export const siteText: SiteStrings = { site, pages, nav, notFound, home };
