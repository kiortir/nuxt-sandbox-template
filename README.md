# nuxt-sandbox-template

Отправная точка для проектов-песочниц на Nuxt 4: упорядоченный каркас, эталонный вертикальный
срез, моки как граждане первого класса и гейты, которые держат порядок, пока проект растёт.

Проверено исполнением на: Nuxt 4.7.1, Nuxt UI 4.13.3, Pinia 4.1.1, Vitest 5.1.2,
TypeScript 6.0.3 + vue-tsc 3.4.4, ESLint 10.17 (`@nuxt/eslint` 1.17), Yarn 4.19 (`nodeLinker: node-modules`).

## Стек

| Слой | Что |
|---|---|
| Приложение | Nuxt 4, SPA (`ssr: false`), Nuxt UI (Tailwind, Lucide), Pinia |
| Клиент | TypeScript, Vue composables, формы на Yup + `UForm` |
| Сервер | Nitro: `server/api` handlers → сервисы → порты домена → адаптеры |
| Границы | Nuxt Layers как Bounded Contexts (`layers/<domain>/`), правила ESLint |
| Проверки | `yarn check` = ESLint (границы слоёв) + `nuxt typecheck` + Vitest |

## Создать проект из шаблона

`nuxi init` и `create nuxt` не принимают локальный каталог как шаблон, поэтому — копия файлов:

```bash
# 1. Экспортировать отслеживаемые файлы (без .git, node_modules и артефактов)
mkdir -p ~/projects/my-app
git -C ~/projects/nuxt-sandbox-template archive HEAD | tar -x -C ~/projects/my-app
cd ~/projects/my-app
git init -b main

# 2. Поставить и запустить
corepack enable
yarn install        # postinstall → nuxt prepare (генерирует .nuxt)
yarn dev            # http://localhost:3000 → редирект на /users
yarn check          # lint + typecheck + tests — должно быть зелёным «из коробки»
yarn build && node .output/server/index.mjs
```

После правки `name` в `package.json` и первого коммита шаблон больше не нужен: правила
живут в репозитории проекта (`AGENTS.md`, `agents/conventions.md`, `eslint.config.mjs`).

## Структура

```text
app/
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

**Новая feature** — по образцу `app/features/users`: `api/` → `model/` → `ui/` → страница.

**Переход к реальному бэкенду** — реализовать `infrastructure/<name>.repository.ts` по тому же порту,
выбрать адаптер в сервисе по `useRuntimeConfig().mocks`, поставить `NUXT_PUBLIC_MOCKS=false`,
удалить мок и фикстуры. Клиент не меняется: он с самого начала ходит через `/api/...`.

## Агентам

`AGENTS.md` в корне указывает на [`agents/conventions.md`](agents/conventions.md) — правила,
контракт ошибок, работа с моками, тесты, «чего не делать». Минимальный промпт для нового проекта:

```text
Проект развёрнут из nuxt-sandbox-template. Прочитай agents/conventions.md целиком.
Добавь домен «<имя>» как layer по образцу layers/user и feature на клиенте по образцу
app/features/users. Данные — мок-адаптер с фикстурами. В конце — зелёный yarn check.
```

## Замечания по тулингу

Подробности — в `agents/conventions.md`, §10. Коротко:

- Yarn 4.19: build-скрипты пакетов отключены по умолчанию (шаблону не нужны); версия пакета,
  опубликованная меньше суток назад, попадает под карантин (YN0016) — берите предыдущую.
- Предупреждения YN0002/YN0086 про опциональные peer-зависимости при `yarn install` — норма.
- `ssr: false`: неизвестный `/api/*` отдаёт SPA-шелл HTML с 200; `POST`-handler отвечает 200
  (нужен 201 — `setResponseStatus(event, 201)`).
