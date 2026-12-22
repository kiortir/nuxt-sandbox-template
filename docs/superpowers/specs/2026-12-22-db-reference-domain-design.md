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
- Рефакторинг `layers/user` под единый расклад слоя: `services/` на уровне слоя,
  маппинг Entity→ResponseDto в контроллерах.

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
- **Схема/репозитории per-layer, парами по диалектам:** у drizzle нет кросс-диалектной схемы by
  design — `pgTable` и `sqliteTable` несовместимы типами, единый Table builder не планируется
  (обсуждения drizzle #5269, #5385). Поэтому схема и репозиторий живут парами
  (`note.schema.ts` + `note.schema.postgres.ts`, `note.drizzle.repository.ts` +
  `note.drizzle.postgres.repository.ts`), написанными на подмножестве конструкций и обязанными
  совпадать содержимо. Фабрика соединения `db.ts` возвращает дискриминированное объединение
  `{ driver, db }`; выбор адаптера — в сервисе. Фабрика — ленивый module-level singleton:
  соединение/пул создаётся один раз на процесс, не на запрос; репозиторий принимает `db`
  параметром, в тестах подставляют `:memory:`.
- **PK:** `v7` из `uuid` (`import { v7 as uuidv7 } from 'uuid'`) в репозитории при create;
  колонка `text` (в postgres — тоже text, а не native uuid: генерация в приложении, а не в СУБД).
- **Структура слоя (единый расклад для users и note):** `services/` — на уровне слоя
  (`layers/<name>/services/`), рядом с `domain/`, `infrastructure/`, `shared/`; под `server/`
  остаются только контроллеры (`server/api/**`) и nitro-плагины (`server/plugins/`).
  Сервис возвращает доменные сущности; маппинг Entity→ResponseDto (`toResponseDto`) —
  в контроллере: readBody → assertValid → сервис → toResponseDto. Существующий `users`
  переносится на этот расклад в рамках задачи (владелец шаблона: «services надо вынести
  на один уровень с infrastructure», «toResponseDto надо делать в контроллере»).
- **Модель Note:** `id`, `title`, `content`, `createdAt` (`timestamp`).
- **Порт NoteRepository:** `getAll`, `findById`, `create`, `delete`. Delete
  впервые демонстрирует 404 `NOT_FOUND` из контракта ошибок (§4 конвенций).
- **Клиент:** по образцу users — `app/features/notes/{api,model,ui}`
  (`useNotes`, `useNoteActions`, `NotesView`), страница `app/pages/notes.vue`,
  ссылка в `app/layouts/default.vue`. Список + форма создания + удаление с
  подтверждением, тосты, ошибки через `toErrorMessage`.
- **Демо-данные:** список заметок стартует пустым, UI показывает empty-state;
  seed-механики для БД-домена нет — фикстуры остаются концепцией мок-режима.
- **Тесты:** dto-схемы, сервис с фейковым портом, drizzle-репозиторий на
  in-memory sqlite с теми же миграциями, composables и view по образцу users.

## Эскиз §12 «База данных (Drizzle)» для конвенций

1. ORM — drizzle; другой доступ к БД и «голый» SQL запрещены; drizzle-код —
   только в `infrastructure/` слоя.
2. Драйверы: sqlite = `@libsql/client` (по умолчанию), postgres = `postgres`;
   переключение только конфигом (`NUXT_DB_DRIVER`, `NUXT_DATABASE_URL`); соединение —
   фабрика `infrastructure/db.ts` (дискриминированное объединение `{ driver, db }`) —
   ленивый module-level singleton (пул postgres создаётся один раз, не на запрос);
   репозиторий принимает `db` параметром (тесты — `:memory:`).
3. Схема и репозиторий — парами по диалектам (`<name>.schema.ts` + `<name>.schema.postgres.ts`,
   `<name>.drizzle.repository.ts` + `<name>.drizzle.postgres.repository.ts`): у drizzle нет
   кросс-диалектной схемы by design. Пары пишутся только на подмножестве конструкций обоих
   диалектов (text, integer, boolean, timestamp; RETURNING можно) и обязаны совпадать:
   изменил одну — измени вторую. Нельзя: jsonb, массивы, native enum, serial.
4. PK — uuidv7, генерируется в репозитории (`import { v7 as uuidv7 } from 'uuid'`),
   колонка text.
5. Миграции — `drizzle-kit generate` (скрипты `db:generate`, `db:generate:postgres`) →
   `infrastructure/migrations/{sqlite,postgres}/` (SQL в git).
6. Миграции применяются автоматически при старте сервера (nitro-плагин слоя); служебная
   таблица — штатная `__drizzle_migrations` drizzle (решение исполнителя: одна на БД;
   per-layer имена — только если появятся два БД-слоя и возникнет конфликт); в docker
   папку миграций копирует Dockerfile.
7. Тесты репозитория — in-memory sqlite с теми же миграциями; postgres-репозиторий
   покрывают typecheck и ручной smoke; postgres в CI не гоняется.
8. Файл sqlite — `.data/app.db` (gitignored); в docker — volume.
9. Флаг `NUXT_PUBLIC_MOCKS` на БД-домены не влияет: они всегда используют
   реальную БД.

## Отдано на усмотрение исполнителя

- Точные имена env-переменных и значений по умолчанию (предложены выше).
- Расположение nitro-плагина миграций и способ подключения SQL-папки
  (`drizzle-kit` out-каталог); имя таблицы миграций — решено: штатная
  `__drizzle_migrations` drizzle, одна на БД (пересмотреть при втором БД-слое).
- Точная схема страницы `/notes` — по образцу `/users`.
- README-раздел «База данных»: локальный postgres одной командой `docker run`,
  volume для `.data`, пример `.env`.
- Проверка, что libsql-бинарник попадает в `.output` при `yarn build`
  (docker build — ручная проверка, в CI нет).
