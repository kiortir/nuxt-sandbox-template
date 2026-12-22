# nuxt-sandbox-template

Отправная точка для проектов-песочниц на Nuxt 4: упорядоченный каркас, эталонный вертикальный
срез, моки как граждане первого класса и гейты, которые держат порядок, пока проект растёт.
Лицензия — MIT (`LICENSE`).

Проверено исполнением на: Nuxt 4.7.1, Nuxt UI 4.13.3, Pinia 4.1.1, Vitest 5.1.2,
TypeScript 6.0.3 + vue-tsc 3.4.4, ESLint 10.17 (`@nuxt/eslint` 1.17), Yarn 4.19 (`nodeLinker: node-modules`).

## Стек

| Слой       | Что                                                                    |
| ---------- | ---------------------------------------------------------------------- |
| Приложение | Nuxt 4, SPA (`ssr: false`), Nuxt UI (Tailwind, Lucide), Pinia          |
| Клиент     | TypeScript, Vue composables, формы на Yup + `UForm`                    |
| Сервер     | Nitro: `server/api` handlers → сервисы → порты домена → адаптеры       |
| Границы    | Nuxt Layers как Bounded Contexts (`layers/<domain>/`), правила ESLint  |
| Проверки   | `yarn check` = ESLint (границы слоёв) + `nuxt typecheck` + Vitest      |
| Формат     | Prettier 3 (`eslint-config-prettier`); pre-commit: husky + lint-staged |
| Коммиты    | Conventional Commits, commitlint в commit-msg хуке                     |
| CI         | GitHub Actions + GitLab CI: `corepack yarn check`                      |

## Создать проект из шаблона

Проект создаётся через `create-nuxt` (`nuxi init` в Nuxt 4.7 больше не создаёт проекты).
Все команды ниже проверены на этом шаблоне.

```bash
corepack enable          # один раз: yarn 4 из поля packageManager
                         # (подменит глобальный yarn 1.22; альтернатива — corepack yarn <команда>)

yarn dlx create-nuxt@latest \
  --template "git:$HOME/projects/nuxt-sandbox-template" \
  --gitInit --packageManager yarn --no-modules \
  ~/projects/my-app

cd ~/projects/my-app
git branch -m main       # без init.defaultBranch создаётся master; коммита нет
git add -A && git commit -m "Старт из nuxt-sandbox-template"
yarn check               # lint + typecheck + tests — зелёный «из коробки»
yarn dev                 # http://localhost:3000 → редирект на /users
yarn build && node .output/server/index.mjs
```

`create-nuxt` разворачивает HEAD репозитория шаблона (незакоммиченные правки не попадают),
переписывает `name` в `package.json` на slug каталога и ставит зависимости.

**Для агентов и скриптов** — неинтерактивно, без установки и без git:

```bash
yarn dlx create-nuxt@latest --template "git:$HOME/projects/nuxt-sandbox-template" \
  --no-gitInit --no-install --no-modules ~/projects/my-app
```

**Если шаблон опубликован** — тот же `create-nuxt`, другой `--template`:

| `--template`                                                                                           | Что                                                                                                            |
| ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `git:<путь>`                                                                                           | локальный репозиторий                                                                                          |
| `https+git://git.example.com/group/nuxt-sandbox-template.git#main`                                     | любой git-репозиторий обычным `git clone` (права — учётные данные git); SSH: `ssh+git:git@host:group/repo.git` |
| `https://git.example.com/group/nuxt-sandbox-template/-/archive/main/nuxt-sandbox-template-main.tar.gz` | tarball (ссылка «archive» в GitLab/GitHub)                                                                     |
| `gh:owner/nuxt-sandbox-template`                                                                       | GitHub                                                                                                         |

После `#` — ветка или тег. Суффикс — `+git` **в конце** схемы (`https+git:`, а не `git+https:`):
иначе значение ищется в реестре штатных шаблонов Nuxt и получается 404 — как и для пути
без префикса провайдера.

Замечания:

- Флаги только `--gitInit` / `--no-gitInit`: `--gitInit false` разбирается как имя каталога.
- Первый `yarn install` правит в `yarn.lock` одну запись — имя воркспейса под новый `name`;
  зависимости не меняются. Закоммитьте lockfile (`yarn install --immutable` до этого не пройдёт).
- Git-форма проверена на локальном bare-репозитории (`file+git://`), tarball — по HTTP на
  localhost; `https+git:`/`ssh+git:` и `gh:` идут по тому же коду, но на реальном хосте не запускались.

После первого коммита шаблон больше не нужен: правила живут в репозитории проекта
(`AGENTS.md`, `agents/conventions.md`, `eslint.config.mjs`).

## Структура

```text
app/
  layouts/default.vue                  UHeader + UNavigationMenu; пункты — домены
  error.vue                            statusCode, сообщение, clearError на /
  pages/users.vue                      страница = <UsersView> в <UContainer> (только композиция)
  features/users/
    ui/UsersView.vue                   форма + список; знает только model и схемы
    model/useUsers.ts                 чтение: pending / users / errorMessage
    model/useUserActions.ts           мутации: ActionResult + тост
    api/user.repository.ts             единственное место с $fetch
shared/
  api/http.ts                          api (будущая auth) и apiPublic
  api/errors.ts                        контракт ошибок: toErrorMessage, toFieldErrors, getErrorStatus
server/utils/validation.ts             assertValid(schema, data) → 400 VALIDATION с полями
layers/user/                           Bounded Context «user»
  nuxt.config.ts                       обязателен (может быть пустым)
  index.ts                             публичный контракт слоя для других слоёв
  shared/user.dto.ts                   Yup-схема + типы DTO — единственный источник для клиента и сервера
  domain/user.model.ts, user.port.ts   модель и то, что домену нужно от хранилища
  infrastructure/
    user.fixtures.ts                   моковые данные
    user.mock.repository.ts            мок-адаптер порта (in-memory)
  server/api/users/index.get.ts, index.post.ts   handlers
  server/services/users/user.service.ts           бизнес-логика; выбирает адаптер
eslint.config.mjs                      строгие правила + границы слоёв
vitest.config.ts
```

## Как развивать

**Новый домен** — по образцу `layers/user`:

1. `layers/<name>/` с `nuxt.config.ts`, `index.ts`, `shared/<name>.dto.ts`, `domain/`, `infrastructure/`,
   `server/api/`, `server/services/`.
2. `...layer('<name>')` в `eslint.config.mjs` — без этого границы слоя не проверяются.
3. Один сегмент URL — один layer (`/api/<name>/**`).
4. Тесты: схема, сервис, composables.
5. Пункт навигации — `links` в `app/layouts/default.vue`.

**Новая feature** — по образцу `app/features/users`: `api/` → `model/` → `ui/` → страница.

**Переход к реальному бэкенду** — реализовать `infrastructure/<name>.repository.ts` по тому же порту,
выбрать адаптер в сервисе по `useRuntimeConfig().mocks`, поставить `NUXT_PUBLIC_MOCKS=false`,
удалить мок и фикстуры. Клиент не меняется: он с самого начала ходит через `/api/...`.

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

Сборка трёхстадийная (deps → build → runner на `node:24-alpine`, yarn через corepack). Рантайм —
только `.output` с Nitro node-сервером: при `ssr: false` наличие `server/api/**` всё равно требует
node-сервера, статический хостинг не подходит. В образе есть HEALTHCHECK (встроенный `fetch` Node —
curl в alpine нет): статус — `docker inspect --format '{{.State.Health.Status}}' <контейнер>`.
Переменные окружения — см. `.env.example`.

```bash
docker build -t my-app .
docker run -p 3000:3000 my-app   # http://localhost:3000
```

## CI

Оба файла гоняют `corepack yarn check` (lint + typecheck + tests) на каждый push в main и PR:

- GitHub Actions: `.github/workflows/ci.yml` — Node берётся из `.node-version`.
- GitLab CI: `.gitlab-ci.yml` — образ `node:24-alpine`.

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
  и `node:24-alpine` в Dockerfile.
- vitest `environment: 'nuxt'` не монтирует серверные роуты `layers/*` — компонентные тесты ходят
  через `registerEndpoint` (образец — `UsersView.test.ts`).
- Предупреждения YN0002/YN0086 про опциональные peer-зависимости при `yarn install` — норма.
- `ssr: false`: неизвестный `/api/*` отдаёт SPA-шелл HTML с 200; `POST`-handler отвечает 200
  (нужен 201 — `setResponseStatus(event, 201)`).
