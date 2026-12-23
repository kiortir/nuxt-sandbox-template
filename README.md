# nuxt-sandbox-template

[![CI](https://github.com/kiortir/nuxt-sandbox-template/actions/workflows/ci.yml/badge.svg)](https://github.com/kiortir/nuxt-sandbox-template/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Node](https://img.shields.io/badge/node-%3E%3D24-339933)
![Nuxt](https://img.shields.io/badge/Nuxt-4-00DC82)
![Yarn](https://img.shields.io/badge/Yarn-4.19-2C8EBB)

Отправная точка для проектов-песочниц на Nuxt 4: упорядоченный каркас, эталонный вертикальный
срез, моки как граждане первого класса и гейты, которые держат порядок, пока проект растёт.
Лицензия — MIT (`LICENSE`).

## Возможности

- **Гексагональный домен-слой**: порт → сервис → адаптер; границы слоёв проверяет ESLint.
- **Два эталонных среза**: `users` — мок-режим с фикстурами (`NUXT_PUBLIC_MOCKS`), `notes` —
  настоящая БД (Drizzle + sqlite, авто-миграции при старте, PK uuidv7).
- **Контракт ошибок и форм** — один и тот же на клиенте и сервере (Yup-схемы + DTO).
- **Гейт `yarn check`**: ESLint-границы + typecheck (клиент **и** сервер, project references) + тесты.
- **CI и Docker из коробки**: GitHub Actions + GitLab CI, образ с HEALTHCHECK и volume для БД.
- **Готово для агентов**: `AGENTS.md` + конвенции + MCP-конфиги Nuxt UI.

## Быстрый старт

```bash
corepack enable
yarn dlx create-nuxt@latest --template "gh:kiortir/nuxt-sandbox-template" \
  --gitInit --packageManager yarn --no-modules my-app
cd my-app && yarn dev   # http://localhost:3000 → лендинг с карточками примеров
```

Подробности и нюансы — в разделе [«Создать проект из шаблона»](#создать-проект-из-шаблона).

Проверено исполнением на: Nuxt 4.7.1, Nuxt UI 4.13.3, Pinia 4.1.1, Drizzle ORM 0.45 +
@libsql/client 0.18, Vitest 5.1.2, TypeScript 6.0.3 + vue-tsc 3.4.4, ESLint 10.17
(`@nuxt/eslint` 1.17), Yarn 4.19 (`nodeLinker: node-modules`).

## Стек

| Слой       | Что                                                                                |
| ---------- | ---------------------------------------------------------------------------------- |
| Приложение | Nuxt 4, SPA (`ssr: false`), Nuxt UI (Tailwind, Lucide), Pinia                      |
| Клиент     | TypeScript, Vue composables, формы на Yup + `UForm`                                |
| Сервер     | Nitro: `server/api` handlers → сервисы → порты домена → адаптеры                   |
| Данные     | Drizzle ORM, sqlite по умолчанию (@libsql/client), миграции drizzle-kit, PK uuidv7 |
| Границы    | Nuxt Layers как Bounded Contexts (`layers/<domain>/`), правила ESLint              |
| Проверки   | `yarn check` = ESLint (границы слоёв) + `nuxt typecheck` + Vitest                  |
| Формат     | Prettier 3 (`eslint-config-prettier`); pre-commit: husky + lint-staged             |
| Коммиты    | Conventional Commits, commitlint в commit-msg хуке                                 |
| CI         | GitHub Actions + GitLab CI: `corepack yarn check`                                  |

## Создать проект из шаблона

Проект создаётся через `create-nuxt` (`nuxi init` в Nuxt 4.7 больше не создаёт проекты).
Все команды ниже проверены на этом шаблоне.

```bash
corepack enable          # один раз: yarn 4 из поля packageManager
                         # (подменит глобальный yarn 1.22; альтернатива — corepack yarn <команда>)

yarn dlx create-nuxt@latest \
  --template "gh:kiortir/nuxt-sandbox-template" \
  --gitInit --packageManager yarn --no-modules \
  my-app

cd my-app
git branch -m main       # без init.defaultBranch создаётся master; коммита нет
yarn husky               # create-nuxt ставит зависимости ДО git init, поэтому
                         # prepare:husky отработал впустую (.git ещё не было) —
                         # ставим хуки до первого коммита
git add -A && git commit -m "chore: старт из nuxt-sandbox-template"
                         # conventional-формат обязателен: commit-msg хук гоняет
                         # commitlint и отклонит сообщение без типа («Старт из…»)
yarn check               # lint + typecheck + tests — зелёный «из коробки»
yarn dev                 # http://localhost:3000 → лендинг с карточками примеров
yarn build && node .output/server/index.mjs
```

`create-nuxt` разворачивает HEAD репозитория шаблона (незакоммиченные правки не попадают),
переписывает `name` в `package.json` на slug каталога и ставит зависимости.

После первого коммита шаблон больше не нужен: правила живут в репозитории проекта
(`AGENTS.md`, `agents/conventions.md`, `eslint.config.mjs`).

## Структура

```text
app/
  layouts/default.vue                  UHeader (тайтл — name из package.json) + UNavigationMenu;
                                       пункты — домены; контент — остаток вьюпорта, скролл внутри
  error.vue                            statusCode, сообщение, clearError на /
  pages/index.vue                      лендинг: карточки-ссылки на оба примера
  pages/users.vue                      страница = <UsersView> в <UContainer> (только композиция)
  pages/notes.vue                      страница БД-домена (см. layers/note)
  features/users/
    ui/UsersView.vue                   таблица + модалка создания; знает только model и схемы
    model/useUsers.ts                 чтение: pending / users / errorMessage
    model/useUserActions.ts           мутации: ActionResult + тост
    api/user.repository.ts             единственное место с $fetch
  features/notes/                      та же структура: ui/ + model/ + api/
shared/
  api/http.ts                          api (будущая auth) и apiPublic
  api/errors.ts                        контракт ошибок: toErrorMessage, toFieldErrors, getErrorStatus
server/utils/validation.ts             assertValid(schema, data) → 400 VALIDATION с полями
server/database/                       общая БД-инфраструктура (БД одна на приложение)
  db.ts                                фабрика соединения (libsql; ленивый singleton)
  migrations/sqlite/0000_*.sql         SQL-миграции всех доменов (drizzle-kit generate)
server/plugins/migrations.ts           авто-миграции при старте сервера
layers/user/                           Bounded Context «user» (мок-эталон)
  nuxt.config.ts                       обязателен (может быть пустым)
  index.ts                             публичный контракт слоя для других слоёв
  shared/user.dto.ts                   Yup-схема + типы DTO — единственный источник для клиента и сервера
  domain/user.model.ts, user.port.ts   модель и то, что домену нужно от хранилища
  infrastructure/
    user.fixtures.ts                   моковые данные
    user.mock.repository.ts            мок-адаптер порта (in-memory)
  services/user.service.ts             бизнес-логика; выбирает адаптер; toUserResponseDto
  server/api/users/index.get.ts, index.post.ts   handlers
layers/note/                           Bounded Context «note» (БД-эталон, §12 conventions)
  shared/note.dto.ts                   Yup-схема + типы DTO
  domain/note.model.ts, note.port.ts   модель и порт хранилища
  infrastructure/
    note.schema.ts                     drizzle-схема (sqliteTable)
    note.drizzle.repository.ts         drizzle-адаптер порта (uuidv7, RETURNING)
  services/note.service.ts             бизнес-логика + toNoteResponseDto
  server/utils/note.runtime.ts         сборка сервиса на реальном соединении (nitro-автоимпорт)
  server/api/notes/index.get.ts, index.post.ts, [id].delete.ts   handlers
eslint.config.mjs                      строгие правила + границы слоёв
vitest.config.ts
```

## Как развивать

**Новый домен** — по образцу `layers/user`:

1. `layers/<name>/` с `nuxt.config.ts`, `index.ts`, `shared/<name>.dto.ts`, `domain/`,
   `infrastructure/`, `services/`, `server/api/`.
2. `...layer('<name>')` в `eslint.config.mjs` — без этого границы слоя не проверяются.
3. Один сегмент URL — один layer (`/api/<name>/**`).
4. Тесты: схема, сервис, composables.
5. Пункт навигации — `links` в `app/layouts/default.vue`.

**Новая feature** — по образцу `app/features/users`: `api/` → `model/` → `ui/` → страница.

**Домен с настоящей БД** — по образцу `layers/note` (правила — §12 `agents/conventions.md`):
drizzle-схема и репозиторий в `infrastructure/` слоя, схема добавляется в `drizzle.config.ts`,
соединение общее — `server/database/db.ts`, сборка сервиса на нём — в `server/utils/` слоя;
миграции общие, генерятся через `corepack yarn db:generate`, применяются автоматически при
старте сервера, PK uuidv7, тесты репозитория на `:memory:`.

**Переход к реальному бэкенду** — реализовать `infrastructure/<name>.repository.ts` по тому же порту,
выбрать адаптер в сервисе по `useRuntimeConfig().mocks`, поставить `NUXT_PUBLIC_MOCKS=false`,
удалить мок и фикстуры. Клиент не меняется: он с самого начала ходит через `/api/...`.

## База данных

Шаблон поставляется с sqlite (Drizzle ORM + `@libsql/client`): файл `file:.data/app.db`
(каталог создаётся автоматически, `.data` в `.gitignore`). База общая для всех доменов:
миграции лежат в `server/database/migrations/sqlite/` и применяются при старте сервера —
ручных шагов нет. Новая миграция после изменения схемы:

```bash
corepack yarn db:generate
```

Конфиг: `runtimeConfig.db.databaseUrl` (по умолчанию `file:.data/app.db`), env
`NUXT_DB_DATABASE_URL` (см. `.env.example`). Посмотреть данные:

```bash
npx @libsql/client file:.data/app.db   # или любой sqlite-клиент
```

Другой диалект (postgres и т.п.) — добавьте пару диалектных схема+репозиторий по §12
conventions: зависимости, конфиг и миграции за автором проекта — шаблон намеренно тянет
только sqlite.

## Хуки и форматирование

Форматирование — Prettier (`.prettierrc.json`: без точек с запятой, одинарные кавычки, ширина 100),
покрывает ts/vue/js/mjs/json/md/yaml/css. ESLint подключён через `eslint-config-prettier` (последний
блок `eslint.config.mjs`) и стилем больше не управляет.

pre-commit хук ставится автоматически при `yarn install` (скрипт `prepare` → `husky`) и гоняет
`lint-staged` только по staged-файлам: Prettier + `eslint --fix` для кода, Prettier для остального.
Хук не запускает typecheck и тесты — `yarn check` остаётся ручным гейтом перед коммитом/PR.

Переразметить всё разом: `yarn prettier --write .`

Сообщения коммитов — Conventional Commits (`feat:`, `fix:`, `chore:`…): commit-msg хук гоняет
commitlint (`commitlint.config.mjs`), нестандартное сообщение коммит не пройдёт. Хук ставится
тем же `prepare`.

## Docker

Сборка трёхстадийная (deps → build → runner на `node:24-slim`, yarn через corepack). Рантайм —
только `.output` с Nitro node-сервером: при `ssr: false` наличие `server/api/**` всё равно требует
node-сервера, статический хостинг не подходит. В образе есть HEALTHCHECK (встроенный `fetch` Node —
curl в slim нет): статус — `docker inspect --format '{{.State.Health.Status}}' <контейнер>`.
Переменные окружения — см. `.env.example`. Папка миграций копируется в образ
(`migrations/`) — авто-миграции находят её при старте. Файл sqlite — volume:

```bash
docker build -t my-app .
docker run -p 3000:3000 -v "$PWD/.data:/app/.data" my-app   # http://localhost:3000
```

## CI

Оба файла гоняют `corepack yarn check` (lint + typecheck + tests) на каждый push в main и PR:

- GitHub Actions: `.github/workflows/ci.yml` — Node берётся из `.node-version`.
- GitLab CI: `.gitlab-ci.yml` — образ `node:24-slim`.

Кэширование зависимостей намеренно не настроено — шаблон ставит простоту выше секунд CI.

## Агентам

`AGENTS.md` в корне указывает на [`agents/conventions.md`](agents/conventions.md) — правила,
контракт ошибок, работа с моками, тесты, «чего не делать». Минимальный промпт для нового проекта:

```text
Проект развёрнут из nuxt-sandbox-template. Прочитай agents/conventions.md целиком.
Добавь домен «<имя>» как layer по образцу layers/user и feature на клиенте по образцу
app/features/users. Данные — мок-адаптер с фикстурами. В конце — зелёный yarn check.
```

`AGENTS.md` — универсальная точка входа для любых агентов; для Claude Code в репо лежит
`CLAUDE.md`-однострочник с `@AGENTS.md`-импортом (Claude Code сам читает AGENTS.md только
с v2.1.277 и без CLAUDE.md в проекте).

Официальный MCP-сервер Nuxt UI (`nuxt-ui`, remote `https://ui.nuxt.com/mcp`, без авторизации)
объявлен универсально — секция MCP в `AGENTS.md` плюс конфиги под харнесы: `.mcp.json`
(портативный формат — Claude Code, VS Code/Copilot), `.cursor/mcp.json` (Cursor), `opencode.json`
(OpenCode). Агент ищет компоненты под задачу (`search-components`), берёт точные props/slots/events
(`get-component-metadata`) и примеры вместо памяти. Детали — правило 29 в conventions.

## Замечания по тулингу

- Yarn 4.19: build-скрипты пакетов отключены по умолчанию (шаблону не нужны); версия пакета,
  опубликованная меньше суток назад, попадает под карантин (YN0016) — берите предыдущую.
- Yarn 4 не энфорсит `engines`: версия Node закреплена `engines` в package.json, `.node-version`
  и `node:24-slim` в Dockerfile.
- vitest `environment: 'nuxt'` не монтирует серверные роуты `layers/*` — компонентные тесты ходят
  через `registerEndpoint` (образец — `UsersView.test.ts`).
- Windows: libsql после `close()` держит хэндл sqlite-файла до сборки мусора (prepared statements
  не финализируются, [libsql-js#228](https://github.com/tursodatabase/libsql-js/issues/228)) —
  `rmSync` временных каталогов в тестах с БД делайте best-effort (`try/catch`), образец —
  `server/database/db.test.ts`.
- Предупреждения YN0002/YN0086 про опциональные peer-зависимости при `yarn install` — норма.
- `core.hooksPath` пустой сразу после создания проекта — норма: create-nuxt ставит зависимости
  до `git init`, поэтому `prepare: husky` отрабатывает раньше появления `.git`. Запустите
  `yarn husky` (или повторный `yarn install` при наличии `.git`), см. раздел «Создать проект».
- `ssr: false`: неизвестный `/api/*` отдаёт SPA-шелл HTML с 200; `POST`-handler отвечает 200
  (нужен 201 — `setResponseStatus(event, 201)`).
- Typecheck: корневой `tsconfig.json` — solution-style (references на проекты `.nuxt`),
  `yarn typecheck` проверяет и серверный код. Автоимпорт-глобалы (`defineNitroPlugin` и др.)
  видны только в серверном контексте: «Cannot find name» в IDE значит, что файл связался
  не с тем проектом — после `nuxt prepare` сделайте Restart TS Server.
