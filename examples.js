// Examples per tab. `real: true` = output order must match real Node.js (checked by test.js).
(function (root) {
  const js = [
    {
      title: 'Основы: стек вызовов и setTimeout',
      real: true,
      code: `function multiply(a, b) {
  return a * b;
}
function square(n) {
  return multiply(n, n);
}
function printSquare(n) {
  const result = square(n);
  console.log(result);
}

setTimeout(function timeout() {
  console.log('таймер 0 мс — но только после всего синхронного кода');
}, 0);

printSquare(4);
console.log('конец скрипта');`,
    },
    {
      title: 'Синхронный код → микрозадачи → макрозадачи',
      real: true,
      code: `console.log('1: синхронно');

setTimeout(() => console.log('5: setTimeout — macrotask'), 0);

Promise.resolve().then(() => console.log('3: then — microtask'));

queueMicrotask(() => console.log('4: queueMicrotask'));

console.log('2: синхронно');`,
    },
    {
      title: 'async / await — что на самом деле происходит',
      real: true,
      code: `async function load() {
  console.log('2: load() стартует синхронно!');
  await null;
  console.log('4: всё после await — это микрозадача');
}

console.log('1: старт');
setTimeout(() => console.log('5: таймер'), 0);
load();
console.log('3: load() вернула промис, идём дальше');`,
    },
    {
      title: 'Цепочка промисов и вложенные микрозадачи',
      real: true,
      code: `setTimeout(() => console.log('timeout'), 0);

Promise.resolve()
  .then(() => {
    console.log('then 1');
    Promise.resolve().then(() => console.log('вложенный then'));
  })
  .then(() => console.log('then 2'));

console.log('sync');`,
    },
    {
      title: 'Книга: вопрос с собеседования (блокировка стека)',
      real: true,
      code: `// Пример 1-2, «Distributed Systems with Node.js».
// Какой порядок и через сколько мс?
setTimeout(() => console.log('A'), 0);
console.log('B');
setTimeout(() => console.log('C'), 100);
setTimeout(() => console.log('D'), 0);

// В книге тут цикл while на ~500 мс.
// blockFor(ms) — имитация тяжёлой синхронной работы
blockFor(500);

console.log('E');
// Ответ: B (1мс) E (501) A D C (~502) — таймер = МИНИМАЛЬНАЯ задержка`,
    },
    {
      title: 'requestAnimationFrame и рендеринг',
      code: `setTimeout(() => console.log('setTimeout'), 0);

requestAnimationFrame(() => {
  console.log('rAF — прямо перед отрисовкой кадра');
  Promise.resolve().then(() => console.log('микрозадача внутри rAF'));
});

Promise.resolve().then(() => console.log('microtask'));
console.log('sync');`,
    },
    {
      title: 'fetch: сеть + промисы',
      code: `console.log('отправляем запрос');

fetch('/api/user')
  .then(res => res.json())
  .then(user => console.log('получили', user));

setTimeout(() => console.log('таймер 10 мс'), 10);
console.log('запрос в полёте, стек свободен');`,
    },
    {
      title: 'Вложенные setTimeout: минимум 4 мс',
      code: `// По спецификации HTML после 5 уровней вложенности
// setTimeout(fn, 0) получает минимум 4 мс
let depth = 0;
function tick() {
  depth++;
  console.log('уровень ' + depth + ', t = ' + performance.now() + ' мс');
  if (depth < 8) setTimeout(tick, 0);
}
setTimeout(tick, 0);`,
    },
    {
      title: 'Голодание: бесконечные микрозадачи',
      code: `// Микрозадачи выполняются, пока очередь не опустеет.
// Если каждая добавляет новую — до таймера и рендера дело не дойдёт.
setTimeout(() => console.log('я никогда не выполнюсь'), 0);

function loop() {
  Promise.resolve().then(loop);
}
loop();`,
    },
  ];

  const node = [
    {
      title: 'Книга: пример 1-5 (event-loop-phases.js)',
      code: `const fs = require('fs');

setImmediate(() => console.log(1));
Promise.resolve().then(() => console.log(2));
process.nextTick(() => console.log(3));

fs.readFile(__filename, () => {
  console.log(4);
  setTimeout(() => console.log(5));
  setImmediate(() => console.log(6));
  process.nextTick(() => console.log(7));
});

console.log(8);
// Ответ из книги: 8, 3, 2, 1, 4, 7, 6, 5 — так и в симуляторе
// (чтение файла дольше, чем первый круг цикла).
// Node v26 на быстром диске печатает 8, 3, 2, 4, 7, 1, 6, 5:
// файл готов уже к первой фазе poll, и 4 обгоняет setImmediate(1).
// Вывод: порядок I/O относительно других фаз зависит от времени I/O.`,
    },
    {
      title: 'Книга: async/await между фазами',
      real: true,
      code: `const sleep_st = (t) => new Promise((r) => setTimeout(r, t));
const sleep_im = () => new Promise((r) => setImmediate(r));

(async () => {
  setImmediate(() => console.log(1));
  console.log(2);
  await sleep_st(0);
  setImmediate(() => console.log(3));
  console.log(4);
  await sleep_im();
  setImmediate(() => console.log(5));
  console.log(6);
  await 1;
  setImmediate(() => console.log(7));
  console.log(8);
})();
// Ответ из книги: 2, 1, 4, 3, 6, 8, 5, 7`,
    },
    {
      title: 'Книга: то же самое через .then()',
      real: true,
      code: `setImmediate(() => console.log(1));
console.log(2);
Promise.resolve().then(() => setTimeout(() => {
  setImmediate(() => console.log(3));
  console.log(4);
  Promise.resolve().then(() => setImmediate(() => {
    setImmediate(() => console.log(5));
    console.log(6);
    Promise.resolve().then(() => {
      setImmediate(() => console.log(7));
      console.log(8);
    });
  }));
}, 0));
// Ответ из книги: 2, 1, 4, 3, 6, 8, 5, 7`,
    },
    {
      title: 'process.nextTick против Promise',
      real: true,
      code: `Promise.resolve().then(() => {
  console.log('promise 1');
  process.nextTick(() => console.log('nextTick изнутри промиса'));
});
Promise.resolve().then(() => console.log('promise 2'));

process.nextTick(() => console.log('nextTick 1'));
process.nextTick(() => {
  console.log('nextTick 2');
  Promise.resolve().then(() => console.log('promise изнутри nextTick'));
});

console.log('sync');`,
    },
    {
      title: 'setTimeout(0) против setImmediate',
      code: `const fs = require('fs');

// В главном модуле порядок НЕ гарантирован:
// таймер 0 → 1 мс, а успеет ли пройти 1 мс до первой фазы timers,
// зависит от скорости машины. Здесь машина «быстрая».
setTimeout(() => console.log('main: timeout'), 0);
setImmediate(() => console.log('main: immediate'));

// Внутри I/O-колбэка порядок ГАРАНТИРОВАН:
// после poll всегда идёт check, а timers — только на следующем круге
fs.readFile(__filename, () => {
  setTimeout(() => console.log('io: timeout'), 0);
  setImmediate(() => console.log('io: immediate'));
});`,
    },
    {
      title: 'Пул потоков libuv (4 потока)',
      code: `// fs, crypto, dns.lookup, zlib идут в пул потоков libuv.
// По умолчанию 4 потока (максимум 1024).
// Попробуйте раскомментировать строку ниже:
// process.env.UV_THREADPOOL_SIZE = 5;
const crypto = require('crypto');

for (let i = 1; i <= 5; i++) {
  crypto.pbkdf2('secret', 'salt', 100000, 64, 'sha512', () => {
    console.log('hash ' + i + ': ' + performance.now() + ' мс');
  });
}`,
    },
    {
      title: 'Книга: голодание через nextTick',
      code: `// «Never break up work using process.nextTick()»
// Очередь nextTick никогда не опустеет → цикл застрянет в одной фазе.
setInterval(() => console.log('hi'), 10);

const nt_recursive = () => process.nextTick(nt_recursive);
nt_recursive(); // setInterval никогда не выполнится`,
    },
    {
      title: 'Книга: setImmediate не блокирует цикл',
      code: `// setImmediate внутри фазы check попадает в СЛЕДУЮЩУЮ итерацию,
// поэтому между ними успевают выполняться таймеры и I/O.
let ticks = 0;
let hi = 0;
const si_recursive = () => {
  ticks++;
  if (hi < 2) setImmediate(si_recursive);
};
si_recursive();

const t = setInterval(() => {
  hi++;
  console.log('hi после ' + ticks + ' итераций setImmediate');
  if (hi === 2) clearInterval(t);
}, 5);`,
    },
    {
      title: 'Все фазы: pending и close',
      code: `// Модель из книги/доков: ошибка TCP → pending, 'close' → close.
// (В реальном Node ошибка connect часто приходит в poll; pending нужен
//  для системных ошибок, которые ОС откладывает.)
const net = require('net');
const fs = require('fs');

const socket = net.connect(1); // порт 1 никто не слушает
socket.on('error', (err) => console.log('pending: ' + err.code));
socket.on('close', () => console.log('close: сокет закрыт'));

setTimeout(() => console.log('timers'), 0);
setImmediate(() => console.log('check'));
fs.readFile(__filename, () => console.log('poll: файл прочитан'));`,
    },
  ];

  const out = { js, node };
  if (typeof module !== 'undefined' && module.exports) module.exports = out;
  else root.EXAMPLES = out;
})(this);
