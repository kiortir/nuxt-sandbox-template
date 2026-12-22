# Дизайн: референс-домен с реальной БД (Drizzle, libsql/postgres)

Дата: 2026-12-22. Статус: согласован с владельцем шаблона (развилки решены).

## Замысел и зачем

В шаблоне `layers/user` демонстрирует паттерн домена на моках. Второй демо-домен —
`note` (заметки) — будет референсом работы с настоящей БД: Drizzle ORM, sqlite по
умолчанию, переключение на postgres конфигом, PK uuidv7. Плюс новый блок правил
в конвенциях, чтобы будущие БД-домены писались по этому образцу.

## Цели

- Drizzle ORM как единственный способ доступа к БД; код — только в `infrastructure/` слоя.
- Sqlite по умолчанию (@libsql/client, файл `.data/app.db`).
- Репозиторий переключается на postgres конфигом (`NUXT_DB_DRIVER`, `NUXT_DATABASE_URL`);
  схема и запросы — один код, только конструкции, валидные в обоих диалектах.
- PK — uuidv7, генерация в репозитории.
- Новый демо-раздел: слой `layers/note` + клиентская feature `app/features/notes`,
  страница `/notes`, пункт в навигации layout'а.
- §12 «База данных (Drizzle)» в `agents/conventions.md` + правки смежных мест
  (§9 «Чего не делать», `.env.example`, README, `eslint.config.mjs` → `...layer('note')`).

## Не-цели

- `users` остаётся на моках — это отдельный референс (демо-режим `NUXT_PUBLIC_MOCKS`).
- Postgres в CI не гоняем: тесты репозитория — на in-memory sqlite.
- В демо нет транзакций, связей между таблицами, пагинации, поиска.
- Флаг `mocks` на БД-домены не влияет: они всегда ходят в реальную БД.

## Анти-цели (что считается провалом даже при работающем коде)

- Drizzle/SQL вне `infrastructure/` слоя.
- Диалект-специфичные конструкции в схеме/запросах (jsonb, массивы, native enum,
  serial), ломающие переключение на postgres.

## Ограничения

- Yarn 4.19 с отключёнными build-скриптами: все новые зависимости должны
  ставиться без компиляции. libsql — прекомпилированные platform-пакеты,
  `postgres` и `uuid` — чистый JS.
- Vitest (`environment: 'nuxt'`) не монтирует серверные роуты layers — сервис
  тестируем через фейковый порт, drizzle-репозиторий — напрямую на `:memory:`.
- Границы слоя: `layers/note` регистрируется в `eslint.config.mjs` через
  `...layer('note')`; внутри слоя импорты только `#layers/note/...`.
- Docker runner копирует только `.output`: нативный модуль libsql должен
  попадать в серверный билд (Nitro externals); файл БД в контейнере — volume
  (`.data`), документируется в README.

## Рассмотренные подходы

1. **Драйвер sqlite — @libsql/client (выбран).** Бинарники идут готовыми
   platform-пакетами, install без сборки — совместим с Yarn 4.19 и любым CI.
   Альтернатива better-sqlite3 отклонена: компилируется node-gyp'ом (python/gcc),
   потребовала бы включать build-скрипты и тянуть тулчейн в CI/Docker.
2. **Миграции — авто-применение на старте (выбрано).** SQL-миграции генерятся
   `drizzle-kit generate` и лежат в слое; при старте сервера nitro-плагин
   применяет их. Для песочницы — ноль ручных шагов. Альтернатива — ручной
   `drizzle-kit push` — отклонена: лишний шаг, о котором легко забыть.
3. **Postgres — postgres.js, зависимость сразу.** Чистый JS, ставится вместе с
   остальными, чтобы переключение было только конфигом, без установки пакетов.

## Ключевые решения

- **Конфиг (server-side, не public):** `runtimeConfig.db = { driver: 'sqlite',
databaseUrl: '' }`; env `NUXT_DB_DRIVER=sqlite|postgres`,
  `NUXT_DATABASE_URL` (для sqlite по умолчанию `file:.data/app.db`).
- **Схема/подключение per-layer:** `layers/note/infrastructure/note.schema.ts`,
  фабрика соединения в том же каталоге; один drizzle-репозиторий работает с
  обоими диалектами (выбор соединения по конфигу).
- **PK:** `uuid.uuidv7()` в репозитории при create; колонка `text` (в postgres —
  тоже text, а не native uuid: генерация в приложении, а не в СУБД).
- **Модель Note:** `id`, `title`, `content`, `createdAt` (`timestamp`).
- **Порт NoteRepository:** `getAll`, `findById`, `create`, `delete`. Delete
  впервые демонстрирует 404 `NOT_FOUND` из контракта ошибок (§4 конвенций).
- **Клиент:** по образцу users — `app/features/notes/{api,model,ui}`
  (`useNotes`, `useNoteActions`, `NotesView`), страница `app/pages/notes.vue`,
  ссылка в `app/layouts/default.vue`. Список + форма создания + удаление с
  подтверждением, тосты, ошибки через `toErrorMessage`.
- **Тесты:** dto-схемы, сервис с фейковым портом, drizzle-репозиторий на
  in-memory sqlite с теми же миграциями, composables и view по образцу users.

## Эскиз §12 «База данных (Drizzle)» для конвенций

1. ORM — drizzle; другой доступ к БД и «голый» SQL запрещены; drizzle-код —
   только в `infrastructure/` слоя.
2. Драйверы: sqlite = `@libsql/client` (по умолчанию), postgres = `postgres`;
   переключение только конфигом (`NUXT_DB_DRIVER`, `NUXT_DATABASE_URL`), код
   схемы/запросов один.
3. Подмножество: схема и запросы — только конструкции обоих диалектов (text,
   integer, boolean, timestamp; RETURNING можно). Нельзя: jsonb, массивы,
   native enum, serial.
4. PK — uuidv7, генерируется в репозитории (`uuid.uuidv7()`), колонка text.
5. Схемы — `layers/<name>/infrastructure/<name>.schema.ts`; миграции —
   `drizzle-kit generate` → `layers/<name>/infrastructure/migrations/` (SQL в git).
6. Миграции применяются автоматически при старте сервера (nitro-плагин слоя);
   ручных шагов в dev нет.
7. Тесты репозитория — in-memory sqlite с теми же миграциями; postgres в CI
   не гоняется.
8. Файл sqlite — `.data/app.db` (gitignored); в docker — volume.
9. Флаг `NUXT_PUBLIC_MOCKS` на БД-домены не влияет: они всегда используют
   реальную БД.

## Отдано на усмотрение исполнителя

- Точные имена env-переменных и значений по умолчанию (предложены выше).
- Расположение nitro-плагина миграций и способ подключения SQL-папки
  (`drizzle-kit` out-каталог); имя таблицы миграций (per-layer, чтобы два
  БД-слоя не спорили за общую `__drizzle_migrations`).
- Точная схема страницы `/notes` — по образцу `/users`.
- README-раздел «База данных»: локальный postgres одной командой `docker run`,
  volume для `.data`, пример `.env`.
- Проверка, что libsql-бинарник попадает в `.output` при `yarn build`
  (docker build — ручная проверка, в CI нет).
