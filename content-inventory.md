# Content inventory (Phase 0)

Источник истины — файлы; здесь перечень того, что новая версия обязана сохранить.
Нет картинок, видео, ссылок, CTA, цен. Язык UI — русский (`lang="ru"`).

## Шапка и панель
- `<title>` «Event Loop — визуализатор (JS и Node.js)»; H1 «Event Loop» + «пошаговый визуализатор».
- Вкладки: «JavaScript · браузер», «Node.js».
- Панель: выбор примера; «▶ Запустить» (Ctrl+Enter); «✎ Редактировать»; ⏮ «В начало (Home)»; ◀ «Шаг назад (←)»; play/pause «(пробел)»; ▶ «Шаг вперёд (→)»; скраббер; счётчик `i / N`; «скорость».

## Панели
- Общие: «Код» (подсказки «нажмите «Запустить» или Ctrl+Enter» / «подсвечена выполняемая строка»), «Консоль» («пока пусто»), карточка-объяснение (типы: синхронно, микрозадача, макрозадача, I/O, рендер, фаза цикла, ожидание, готово, стоп; часы `t = N мс`, в Node «· main» / «· итерация N»), «Call Stack — один поток — одна вещь за раз» («стек пуст»).
- JS: «Web APIs — таймеры и сеть работают вне JS-потока»; строка Event Loop (4 состояния); «Microtask Queue — then / await / queueMicrotask — выполняются ВСЕ»; «Task Queue · macrotask — setTimeout, события, сеть — по ОДНОЙ за круг»; «requestAnimationFrame → Render — ~каждые 16 мс» + «Style → Layout → Paint».
- Node: «main: синхронный код модуля (до старта цикла)»; фазы ① timers ② pending callbacks ③ idle, prepare ④ poll ⑤ check ⑥ close callbacks — с описаниями; «Микрозадачи — после КАЖДОГО колбэка» → «1. process.nextTick», «2. Promise / queueMicrotask»; «libuv — работает параллельно JS»: «Таймеры и сокеты», «Пул потоков (fs, crypto, dns.lookup, zlib)», «Ждут свободный поток».
- Стартовые сообщения для каждой вкладки (index.html, `clearPanels`).

## Шпаргалки
- JS — 8 правил (один стек; Web APIs; круг: 1 задача → все микрозадачи → rAF+рендер; источники микрозадач и голодание; async синхронна до await; setTimeout = минимум, 4 мс после 5 уровней; лишние тики thenable; не блокировать цикл) + легенда.
- Node — 9 правил (main → nextTick → промисы → цикл; фазы; микрозадачи после каждого колбэка, Node ≥ 11; setTimeout 0 = 1 мс и порядок с setImmediate; setImmediate из check → след. итерация, не дробить работу nextTick; poll ждёт; пул 4 потока / UV_THREADPOOL_SIZE ≤ 1024, сеть без пула; Zalgo; условия выхода) + легенда.
- Сноска о симуляторе: длительности (readFile 3 мс, pbkdf2 40 мс, fetch 30 мс, итерация ≈ 1 мс, лимит 900 шагов), список поддерживаемых API, предупреждение про `while`.

## Примеры (examples.js)
JS: 1 Основы: стек и setTimeout · 2 Синхронный → микро → макро · 3 async/await · 4 Цепочка промисов · 5 Книга: вопрос с собеседования (пример 1‑2, `blockFor`) · 6 rAF и рендеринг · 7 fetch · 8 Вложенные setTimeout ≥ 4 мс · 9 Голодание микрозадачами.
Node: 1 Книга 1‑5 (8,3,2,1,4,7,6,5; оговорка про Node v26) · 2 Книга async/await (2,1,4,3,6,8,5,7) · 3 Книга `.then` · 4 nextTick vs Promise · 5 setTimeout(0) vs setImmediate · 6 Пул потоков (5×pbkdf2) · 7 Книга: голодание nextTick · 8 Книга: setImmediate не блокирует · 9 Все фазы: pending и close.

## Пояснения шагов (engine.js)
~60 шаблонов сообщений по темам: стек, старт, console, ошибки, микрозадачи (браузер/Node), промисы и thenable, await, таймеры, fetch/I/O/пул, net, фазы (`PHASE_INFO`), poll-ожидание, рендер, блокировка, остановка по лимиту. Полный перечень с номерами строк — в отчёте content-аудитора (Phase 0).

## Источники
Thomas Hunter II, «Distributed Systems with Node.js» (O'Reilly, 2020), гл. 1 — примеры 1‑2, 1‑5, async, `.then`, starvation, Zalgo, цитаты «don't starve the event loop», «never break up work using process.nextTick()». Доки Node, спецификация HTML. Презентация «The Node.js Event Loop» (AUTO1) — фазы, пул потоков 4/1024. Имя автора в UI не показано.

## Найденные проблемы контента
См. AUDIT.md (разделы Correctness/Content): close/error порядок, перепутанные сообщения «not defined», ложная пометка вложенности, «таймеры в ядре ОС», оговорки nextTick/ESM, rAF-порядок, смешение терминов, склонения.
