# Правила проекта

Это песочница для прототипирования на Nuxt 4 (SPA, `ssr: false`). Каркас устроен так, чтобы
моковые данные заменялись реальными без переписывания клиента, а границы между доменами
держал линтер, а не память. Эталон — layer `layers/user` и feature `app/features/users`:
новой код пишется по их образцу.

Прочитай этот файл целиком до первой правки.

## 1. Поток зависимостей

```text
Клиент (корень проекта)
  app/pages/** → app/features/<name>/ui/** → features/<name>/model/** → features/<name>/api/**
       │                                              │                            │
       └────────────── #layers/<domain>/shared/** (DTO и схемы) ──────────────────────┤
                                                      │                    #shared/api/**
Сервер (внутри каждого layer)                         │
  layers/<d>/server/api/** → layers/<d>/server/services/** → layers/<d>/domain/*.port.ts
                                                                    ↑ implements
                                                      layers/<d>/infrastructure/*.repository.ts

shared/ — общий код клиента и сервера: HTTP-клиенты и контракт ошибок.
```

## 2. Клиент

1. Feature — `app/features/<name>/` с `ui/`, `model/`, `api/`. Внутри feature — относительные импорты.
2. `pages/**`, `components/**`, `features/*/ui/**` знают только `model/` и DTO/схемы из
   `#layers/<domain>/shared/`. Не импортируют `api/*.repository`, `#shared/api/http` и внутренности
   layers — это закрыто линтером.
3. `$fetch` живёт только в `api/<name>.repository.ts`, через `api` / `apiPublic` из `#shared/api/http`.
   Repository — тонкий: типизированные вызовы, без обработки ошибок.
4. `model/use<Name>s.ts` — чтение: `pending`, данные, `error`, `errorMessage` (`''`, когда ошибки нет).
   Загрузка — вызов в setup без `await`: страница не ждёт, показывает skeleton.
   `model/use<Name>Actions.ts` — мутации: ловят ошибки, показывают тост, возвращают `ActionResult`.
5. UI не ловит ошибки: смотрит на `errorMessage`, `pending` и `result.ok`.
6. Формы: схема Yup из DTO (`#layers/<d>/shared/<name>.dto`), `<UForm :schema :state @submit>`,
   ошибки сервера — `form.value?.setErrors(result.errors ?? [])`. Поле формы — `UFormField`.
7. Типы: request-DTO = `yup.InferType<typeof schema>`, response-DTO = интерфейс. `any` запрещён.
8. Pinia — только для состояния, которое переживает переход между страницами. Данные сервера —
   через composables, не через сторы.

## 3. Слои (Nuxt Layers как Bounded Contexts)

9. Новый домен = `layers/<name>/` с `nuxt.config.ts` (обязателен, может быть пустым), `index.ts`,
   `shared/`, `domain/`, `infrastructure/`, `server/api/`, `server/services/` — и `...layer('<name>')`
   в `eslint.config.mjs`. Без записи в конфиге границы слоя ничем не проверяются.
10. Внутри layer `~/` и `@/` указывают на корневое приложение — не использовать. Только
    `#layers/<name>/...` или относительные пути.
11. Чужой layer — только через его `index.ts` (`#layers/<other>`). Внутренности чужого layer
    (`domain/`, `infrastructure/`, `server/`, `app/`, `shared/`) запрещены — и из другого layer, и из корня.
    Клиентским фичам разрешено импортировать `#layers/<domain>/shared/` напрямую.
12. `shared/` (DTO) не зависит от `domain/`. Преобразование DTO ↔ доменная модель — в сервисе.
13. Один сегмент URL — один layer: `/api/users/**` → `layers/user`.
14. Handler (`server/api/**`): `readBody` → `assertValid(schema, body)` (синхронно, без `await`) →
    `create<XService().method(body)` → вернуть DTO. Ошибки handler не ловит.

## 4. Контракт ошибок

15. Сервер бросает `createError({ statusCode, data: { code, message, fields? } })`.
    - `400 VALIDATION` — кидает `assertValid`, с `fields` (имя поля → сообщение);
    - `404 NOT_FOUND`, `403`, `409` с кодом сущности (`EMAIL_TAKEN` и подобными).
      `message` — для человека, на русском: клиент показывает его как есть. Сообщения схем Yup — тоже.
16. Клиент читает контракт только через `toErrorData`, `toErrorMessage`, `toFieldErrors`,
    `getErrorStatus` из `#shared/api/errors`. `FetchError` не разбирать вручную: ofetch кладёт всё тело
    ответа Nitro в `error.data`, а контракт лежит в `error.data.data`.
17. Ветвление по статусу (401/403/404) — через `getErrorStatus(error)`.

## 5. Моки и переход к реальным данным

18. Демо-режим: `runtimeConfig.public.mocks: true`. Сервис работает с портом из `domain/`, а в качестве
    адаптера использует `infrastructure/<name>.mock.repository.ts`. Данные — in-memory на уровне модуля,
    фикстуры — `infrastructure/<name>.fixtures.ts`. Наружу отдаются реальные данные, не заглушки.
19. Клиент всегда ходит через настоящий HTTP на `/api/...`. Моков на клиенте нет — поэтому переход
    к реальному бэкенду клиента не касается.
20. Переход к реальному бэкенду:
    1. реализовать `infrastructure/<name>.repository.ts` по тому же порту;
    2. в сервисе выбирать адаптер по `useRuntimeConfig().mocks`;
    3. выключить моки — `NUXT_PUBLIC_MOCKS=false`;
    4. удалить мок и фикстуры, когда они больше не нужны;
    5. `yarn check`.

## 6. Тесты

Vitest с окружением `nuxt`; globals выключены — `describe`, `it`, `expect`, `vi` импортируются из `vitest`.

21. Тестируем: схемы DTO, сервисы, composables и actions, хелперы `shared/`, `assertValid`.
    Не тестируем: мок-репозитории, `ui/`, снапшоты.
22. Мок модуля — `vi.mock('../api/user.repository', ...)`: путь строка-в-строку с импортом в тестируемом
    файле. Состояние мока — через `vi.hoisted`.
23. Мок автоимпорта (`useToast` и подобных) — только `mockNuxtImport('useToast', () => () => mockToast)`
    из `@nuxt/test-utils/runtime`.
24. Контракт «сервер → клиент» проверяется на настоящем запросе: `registerEndpoint` из
    `@nuxt/test-utils/runtime` + `apiPublic` (образец — `shared/api/errors.test.ts`).

## 7. Линтер

25. Границы — правило `no-restricted-imports` в непересекающихся блоках `files` в `eslint.config.mjs`.
    В flat config поздний блок заменяет раннее правило целиком, поэтому правило клиента повторено
    в UI-блоке-надмножестве. Новый layer — `...layer('<name>')`. Форматирование — Prettier
    (`.prettierrc.json`), `eslint-config-prettier` подключён последним блоком конфига: ESLint
    стилем не управляет, разногласия разбираются `yarn prettier --write .`.

## 8. Готово, когда

`yarn check` зелёный: lint + typecheck + tests. Частично выполненная задача — не готовая задача.

Коммиты — Conventional Commits (`feat:`, `fix:`, `chore:`…): commit-msg хук гоняет commitlint,
нестандартное сообщение коммит не пройдёт.

## 9. Чего не делать

- Голый `$fetch`, `useFetch`, `useAsyncData` вне repository.
- Обработка ошибок в UI или в repository.
- Ловить ошибки в handler и формировать ответ вручную (`setResponseStatus` + свой JSON) — бросать `createError`.
- Передавать `H3Event` в сервис.
- Прямые импорты между `domain/` разных layers; импорт внутренностей чужого layer.
- `any`, `==`, `console.log`.
- Моки на клиенте (`if (import.meta.env.mocked) return fakeData`).
- Изменение формулы DTO «на глаз»: поменял схему — поменял тип, тесты и `index.ts`.

## 10. Визуал и Nuxt UI

26. Визуальные изменения — каскадом, сверху вниз: настройки и конфиги Nuxt UI → глобальный CSS
    (`app/assets/css/main.css`) — крайняя необходимость → кастомные компоненты.
27. Если функциональность предполагает большой набор компонентов/стилей/canvas (дашборды,
    вьюпорты) — предложи агенту ресёрч сторонних зависимостей, прежде чем писать своё.
28. Library-first: для элемента интерфейса берём семантически корректный компонент Nuxt UI.
    Layout — всегда: страницы рендерятся внутри `app/layouts/default.vue`; навигация по доменам —
    `UHeader` + `UNavigationMenu` там (новый домен добавляет пункт в `links`), самописных меню нет.
29. API-детали компонентов Nuxt UI (props, слоты, theme) агент берёт из официального MCP-сервера
    `nuxt-ui` (remote `https://ui.nuxt.com/mcp`): `search-components` → `get-component` с секциями
    (`usage`/`api`/`theme`), а не из памяти. Декларация сервера — секция MCP в `AGENTS.md`; конфиги
    под харнесы лежат в репозитории (`.mcp.json`, `.cursor/mcp.json`, `opencode.json`).

## 11. Проверенные факты (чтобы не наступать)

- `ssr: false`: неизвестный `/api/*` отдаёт SPA-шелл HTML с 200, а не 404.
- `POST`-handler возвращает 200; нужен 201 — `setResponseStatus(event, 201)` в handler.
- Предупреждение pre-commit «lint-staged could not find any staged files matching configured
  tasks» при staged-файлах вне гло­бов (.editorconfig, Dockerfile, LICENSE) — норма, коммит
  проходит.
