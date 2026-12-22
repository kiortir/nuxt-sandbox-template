# БД-референс (note, Drizzle) + рефакторинг users — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Второй демо-домен `note` на настоящей БД (Drizzle, sqlite/libsql по умолчанию, postgres по конфигу, PK uuidv7) + §12 в конвенциях + перенос `users` на единый расклад слоя (`services/` на уровне слоя, маппинг DTO в контроллере).

**Architecture:** Гексагональный слой: порт в `domain/`, диалектные пары схема+репозиторий в `infrastructure/`, сервис в `services/` (возвращает сущности), контроллеры в `server/api/` (маппят в DTO). Соединение — фабрика `db.ts` (дискриминированное объединение, ленивый singleton). Миграции — drizzle-kit generate в SQL + авто-применение nitro-плагином на старте.

**Tech Stack:** drizzle-orm, @libsql/client (sqlite), postgres (postgres.js), uuid (v7), drizzle-kit (generate).

**Spec:** `docs/superpowers/specs/2026-12-22-db-reference-domain-design.md` (план аргументируется от спеки; исполнители читают оба документа).

## Global Constraints

- Всё через `corepack yarn` (глобальный yarn 1.x не подходит); node >= 24.
- Полный гейт `corepack yarn check` (lint+typecheck+test) — ОДИН раз в финальной задаче; в промежуточных задачах только точечные проверки (целевые тесты, `typecheck` в конце тяжёлых задач).
- `no-explicit-any` = error, `eqeqeq`, `no-console` warn — eslint жёсткий; авто-импорты Nuxt (`createError`, `assertValid`, `ref`, …) без импортов.
- Схема/запросы — подмножество конструкций обоих диалектов: text, integer, boolean, timestamp; RETURNING можно; НЕЛЬЗЯ jsonb, массивы, native enum, serial. Пары файлов обязаны совпадать содержимо.
- PK uuidv7, генерация в репозитории, колонка `text` в обоих диалектах.
- `NUXT_PUBLIC_MOCKS` на БД-домены не влияет; конфиг БД — server-side (`runtimeConfig.db`), env `NUXT_DB_DRIVER`, `NUXT_DATABASE_URL`.
- Контракт ошибок: `createError({ statusCode, data: { code, message, fields? } })`; POST возвращает 200 (без 201 — факт §11 конвенций).
- Расклад слоя (оба слоя): `layers/<name>/{domain,services,infrastructure,shared}/`, `server/api/**` — только контроллеры, `server/plugins/` — nitro-плагины. Сервис возвращает сущности; `toResponseDto` — в контроллере.
- Зависимости ставятся без build-скриптов (Yarn 4.19 disableScripts): libsql — готовые бинарники, postgres/uuid/drizzle/drizzle-kit — чистый JS.

## Review Focus

1. Каталог `.data` не существует при первом запуске → фабрика обязана создать (`mkdirSync`), иначе libsql бросает при открытии `file:.data/app.db`. Пин: тест фабрики на свежем tmp-пути (Task 6).
2. Пара диалектов разошлась (колонку добавили в sqlite и забыли в postgres) → тест сравнения ключей колонок (Task 5).
3. DELETE несуществующей заметки → 404 `NOT_FOUND` из контракта (не 500, не тихий 200). Пин: тест сервиса (Task 9).
4. libsql-бинарник не попал в `.output` при `yarn build` → preview/docker падает на require. Проверка: финальная задача (Task 14, build + наличие `@libsql` в `.output/server/node_modules`).
5. Клиентский код импортирует серверное (`services/`, `*.repository`, `/api/`) — eslint-границы слоя (Task 10); правило из `layer()` должно покрывать и вынесенный `services/`.

---

### Task 1: Зависимости и конфиги drizzle

**Files:**

- Modify: `package.json` (deps + scripts)
- Create: `drizzle.config.ts`, `drizzle.config.postgres.ts`
- Modify: `nuxt.config.ts` (runtimeConfig.db)

**Interfaces:**

- Produces: скрипты `db:generate` / `db:generate:postgres`; `runtimeConfig.db = { driver: 'sqlite', databaseUrl: 'file:.data/app.db' }` (читается Task 6 через `useRuntimeConfig()`).

- [ ] **Step 1: Добавить зависимости**

```bash
corepack yarn add drizzle-orm @libsql/client postgres uuid
corepack yarn add -D drizzle-kit
```

- [ ] **Step 2: drizzle.config.ts (sqlite)**

```ts
import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  dialect: 'sqlite',
  schema: './layers/note/infrastructure/note.schema.ts',
  out: './layers/note/infrastructure/migrations/sqlite',
})
```

- [ ] **Step 3: drizzle.config.postgres.ts** — то же, но `dialect: 'postgres'`, schema `./layers/note/infrastructure/note.schema.postgres.ts`, out `.../migrations/postgres`.

- [ ] **Step 4: скрипты в package.json**

```json
"db:generate": "drizzle-kit generate",
"db:generate:postgres": "drizzle-kit generate --config drizzle.config.postgres.ts"
```

- [ ] **Step 5: nuxt.config.ts — добавить в runtimeConfig**

```ts
db: {
  driver: 'sqlite', // NUXT_DB_DRIVER=sqlite|postgres
  databaseUrl: 'file:.data/app.db', // NUXT_DATABASE_URL
},
```

- [ ] **Step 6: Проверить**: `corepack yarn install` — успешно, без build-скриптов; `git status` — lockfile обновлён.

- [ ] **Step 7: Commit** `feat: add drizzle orm and db config`

### Task 2: Рефакторинг users — services/ на уровень слоя, маппинг в контроллере

**Files:**

- Create: `layers/user/services/user.service.ts`, `layers/user/services/user.service.test.ts`
- Modify: `layers/user/server/api/users/index.get.ts`, `index.post.ts`, `layers/user/index.ts`
- Delete: `layers/user/server/services/users/user.service.ts`, `user.service.test.ts`

**Interfaces:**

- Produces: `createUserService(): { listUsers(): Promise<User[]>; createUser(input: CreateUserRequestDto): Promise<User> }` — возвращает СУЩНОСТИ (`createdAt: Date`); новый экспорт `toUserResponseDto(user: User): UserResponseDto` из сервиса (маппинг-функция живёт рядом с сервисом, ВЫЗЫВАЕТСЯ в контроллере).

- [ ] **Step 1: Переписать тест сервиса под сущности** (`layers/user/services/user.service.test.ts`): `listUsers()` возвращает `User[]` — `createdAt` это `Date` (`expect(users[0].createdAt).toBeInstanceOf(Date)`), остальные поля как в фикстурах; happy-path create — `toMatchObject({ email, name })`, `id` не пустой, `createdAt` — Date; 409 EMAIL_TAKEN — без изменений (`rejects.toMatchObject({ statusCode: 409, data: { code: 'EMAIL_TAKEN' } })`).

- [ ] **Step 2: Перенести сервис** в `layers/user/services/user.service.ts`: убрать `toResponseDto`/DTO-импорты, `listUsers`/`createUser` возвращают `User`; добавить и экспортировать `toUserResponseDto(user: User): UserResponseDto` (`createdAt.toISOString()`). Импорт мок-адаптера — `#layers/user/infrastructure/user.mock.repository` (не меняется).

- [ ] **Step 3: Контроллеры маппят сами**: `index.get.ts` — `const users = await createUserService().listUsers(); return users.map(toUserResponseDto)`; `index.post.ts` — readBody → assertValid → `createUser` → `toUserResponseDto(await …)`. Импорты `#layers/user/services/user.service`.

- [ ] **Step 4: layers/user/index.ts** — путь экспорта `./services/user.service` (+ экспорт типа `User`? нет: `export type { CreateUserRequestDto, UserResponseDto }` остаётся).

- [ ] **Step 5: Удалить старые файлы**, запустить `corepack yarn vitest run layers/user` — PASS.

- [ ] **Step 6: Commit** `refactor: move user service to layer root, map dto in controller`

### Task 3: Слой note — каркас, sqlite-схема, миграции

**Files:**

- Create: `layers/note/nuxt.config.ts` (пустой `defineNuxtConfig({})`, как у user), `layers/note/domain/note.model.ts`, `layers/note/domain/note.port.ts`, `layers/note/infrastructure/note.schema.ts`, `layers/note/infrastructure/migrations/sqlite/` (генерация)
- Modify: `.gitignore` (+ `.data/`, если нет)

**Interfaces:**

- Produces: `interface Note { id: string; title: string; content: string; createdAt: Date }`; порт (Task 4/9):

```ts
export interface NoteRepository {
  getAll(): Promise<Note[]>
  findById(id: string): Promise<Note | null>
  create(input: Omit<Note, 'id'>): Promise<Note>
  delete(id: string): Promise<Note | null>
}
```

- Produces: sqlite-таблица `notes` — колонки `id` (text PK), `title` (text notNull), `content` (text notNull), `created_at` (integer mode timestamp_ms notNull); экспорт `notes` из `note.schema.ts` (sqliteTable).

- [ ] **Step 1: Каркас слоя** — `nuxt.config.ts` как в user; `.gitignore` — `.data/`.
- [ ] **Step 2: note.model.ts + note.port.ts** — сигнатуры выше.
- [ ] **Step 3: note.schema.ts** — `sqliteTable('notes', { id: text('id').primaryKey(), title: text('title').notNull(), content: text('content').notNull(), createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull() })`. Импорт: `import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'`.
- [ ] **Step 4: Сгенерировать миграции**: `corepack yarn db:generate` → в `migrations/sqlite/` появились `0000_*.sql` + `meta/_journal.json`; SQL содержит `CREATE TABLE \`notes\``.
- [ ] **Step 5: typecheck**: `corepack yarn typecheck` — PASS (алиас `#layers/note` создан).
- [ ] **Step 6: Commit** `feat: note layer scaffold with sqlite schema and migrations`

### Task 4: Репозиторий sqlite (TDD)

**Files:**

- Test: `layers/note/infrastructure/note.drizzle.repository.test.ts`
- Create: `layers/note/infrastructure/note.drizzle.repository.ts`

**Interfaces:**

- Consumes: `notes` из `note.schema.ts`, порт из `domain/note.port.ts`.
- Produces: `createDrizzleNoteRepository(db: LibSQLDatabase): NoteRepository` (тип `LibSQLDatabase` из `drizzle-orm/libsql`); `create` генерирует `id` через `import { v7 as uuidv7 } from 'uuid'`.

- [ ] **Step 1: Тест** — `createClient({ url: ':memory:' })` + `drizzle(client)`; в `beforeAll` — `migrate(db, { migrationsFolder: resolve(import.meta.dirname, 'migrations/sqlite') })` (`migrate` из `drizzle-orm/libsql/migrator`). Тесты: (a) create→getAll: одна заметка, поля совпадают, `createdAt` — Date; (b) findById находит, по чужому id — null; (c) delete возвращает удалённую запись, повторный delete — null; (d) `created.id[14] === '7'` (version-нибл uuidv7) и длина 36.
- [ ] **Step 2: Запустить** `corepack yarn vitest run layers/note` — FAIL (файла репозитория нет).
- [ ] **Step 3: Реализовать** `note.drizzle.repository.ts`: getAll — `db.select().from(notes).orderBy(desc(notes.createdAt))`; findById — `where(eq(notes.id, id))` + `limit(1)` → `?? null`; create — `db.insert(notes).values({ ...input, id: uuidv7() }).returning()` → `[0]`; delete — `db.delete(notes).where(eq(notes.id, id)).returning()` → `[0] ?? null`.
- [ ] **Step 4: Запустить** — PASS.
- [ ] **Step 5: Commit** `feat: sqlite drizzle note repository`

### Task 5: Пара postgres — схема, репозиторий, миграции

**Files:**

- Create: `layers/note/infrastructure/note.schema.postgres.ts`, `layers/note/infrastructure/note.drizzle.postgres.repository.ts`, `layers/note/infrastructure/migrations/postgres/` (генерация)
- Test: `layers/note/infrastructure/note.schema.pair.test.ts`

**Interfaces:**

- Consumes: тот же порт; pg-таблица с теми же именами колонок/свойств.
- Produces: `createPostgresNoteRepository(db: PostgresJsDatabase): NoteRepository` (`PostgresJsDatabase` из `drizzle-orm/postgres-js`); pg-таблица: `text('id').primaryKey()`, `text('title').notNull()`, `text('content').notNull()`, `timestamp('created_at', { mode: 'date' }).notNull()` — имена и свойства 1-в-1 с sqlite-парой (тип носителя различается: integer vs timestamp — допустимо).

- [ ] **Step 1: Pair-тест (сначала)**: импортировать обе таблицы (`notes` из обеих схем), `expect(Object.keys(sqliteNotes)).toEqual(Object.keys(pgNotes))` + сравнить `Object.keys(каждая колонка)` — упрощённо: ключи таблиц равны.
- [ ] **Step 2: Запустить** — FAIL (pg-схемы нет).
- [ ] **Step 3: Реализовать** pg-схему и pg-репозиторий (копия sqlite-репозитория: те же запросы, `pgNotes`, тот же uuidv7).
- [ ] **Step 4: `corepack yarn db:generate:postgres`** → `migrations/postgres/0000_*.sql` с `CREATE TABLE "notes"`.
- [ ] **Step 5: Запустить** `corepack yarn vitest run layers/note` — PASS; typecheck — pg-репозиторий типобезопасен.
- [ ] **Step 6: Commit** `feat: postgres twin schema and repository for notes`

### Task 6: Фабрика соединения db.ts (TDD)

**Files:**

- Test: `layers/note/infrastructure/db.test.ts`
- Create: `layers/note/infrastructure/db.ts`

**Interfaces:**

- Produces (точные сигнатуры):

```ts
export type NoteDb =
  { driver: 'sqlite'; db: LibSQLDatabase } | { driver: 'postgres'; db: PostgresJsDatabase }

export function createNoteDb(config: {
  driver: 'sqlite' | 'postgres'
  databaseUrl: string
}): Promise<NoteDb>
export async function getNoteDb(): Promise<NoteDb> // useRuntimeConfig().db + module-level singleton
```

- `createNoteDb` для sqlite: если `databaseUrl` начинается с `file:` — `mkdirSync(dirname(path), { recursive: true })`; клиент `createClient({ url })`, `drizzle(client)`. Для postgres: `postgres(url)` + `drizzle`. Пустой `databaseUrl` у postgres → `throw new Error('NUXT_DATABASE_URL обязателен для драйвера postgres')`.

- [ ] **Step 1: Тест** — (a) sqlite c `file:<tmpdir>/nested/x.db`: `createNoteDb` резолвится, `driver === 'sqlite'`; после `await db.run(sql`select 1`)` (`sql` из `drizzle-orm`) файл `x.db` существует (родительский каталог создан фабрикой); (b) postgres с пустым url — `rejects.toThrow(/NUXT_DATABASE_URL/)`. tmpdir — `mkdtemp` в `os.tmpdir()`, cleanup.
- [ ] **Step 2: Запустить** — FAIL.
- [ ] **Step 3: Реализовать** `db.ts` (createNoteDb + getNoteDb с кэшем `let cached: NoteDb | undefined`; `useRuntimeConfig()` — только внутри getNoteDb).
- [ ] **Step 4: Запустить** — PASS.
- [ ] **Step 5: Commit** `feat: note db connection factory with driver switch`

### Task 7: Плагин авто-миграций

**Files:**

- Create: `layers/note/server/plugins/migrations.ts`

**Interfaces:**

- Consumes: `getNoteDb`, папки миграций Task 3/5.
- Produces: nitro-плагин, применяющий миграции при старте сервера (drizzle сам создаёт служебную таблицу `__drizzle_migrations` — per-layer имена для неё НЕ нужны, т.к. таблица одна на БД; если конфликт обнаружится при добавлении второго БД-слоя — тогда `<name>_migrations`).

- [ ] **Step 1: Реализовать**: `resolveMigrationsFolder(driver)` — кандидаты в порядке: `resolve(process.cwd(), 'layers/note/infrastructure/migrations/<dialect>')` (dev/source), `resolve(process.cwd(), 'migrations/note/<dialect>')` (docker, папку копирует Dockerfile); если ни один не `existsSync` — throw с перечнем путей. `defineNitroPlugin(async () => { const { db, driver } = await getNoteDb(); … })`; ветка sqlite — `migrate` из `drizzle-orm/libsql/migrator`, postgres — из `drizzle-orm/postgres-js/migrator` (union сужается по `driver`).
- [ ] **Step 2: typecheck** — PASS. (Смок-запуск — в Task 14.)
- [ ] **Step 3: Commit** `feat: auto-apply note migrations on server start`

### Task 8: DTO (TDD)

**Files:**

- Test: `layers/note/shared/note.dto.test.ts`
- Create: `layers/note/shared/note.dto.ts`

**Interfaces:**

- Produces:

```ts
export const createNoteSchema = yup.object({
  title: yup.string().required('Обязательное поле').max(200, 'Максимум 200 символов'),
  content: yup.string().max(2000, 'Максимум 2000 символов'),
})
export type CreateNoteRequestDto = yup.InferType<typeof createNoteSchema>
export interface NoteResponseDto {
  id: string
  title: string
  content: string
  createdAt: string
}
```

- [ ] **Step 1: Тест по образцу `layers/user/shared/user.dto.test.ts`** (читать файл перед написанием; включая паттерн `ValidationError.isError`): валидная схема; `title` отсутствует → message «Обязательное поле»; `title` 201 символ → «Максимум 200 символов»; `content` опционален (валидно без него); `content` 2001 символ → ошибка.
- [ ] **Step 2: Запустить** — FAIL → **Step 3: реализовать** → **Step 4: PASS**.
- [ ] **Step 5: Commit** `feat: note dto schemas`

### Task 9: Сервис + контроллеры (TDD)

**Files:**

- Test: `layers/note/services/note.service.test.ts`
- Create: `layers/note/services/note.service.ts`, `layers/note/server/api/notes/index.get.ts`, `index.post.ts`, `[id].delete.ts`

**Interfaces:**

- Consumes: порт, `createDrizzleNoteRepository`/`createPostgresNoteRepository`, `getNoteDb`, `createNoteSchema`.
- Produces:

```ts
export function createNoteService(repo: NoteRepository): {
  listNotes(): Promise<Note[]>
  createNote(input: CreateNoteRequestDto): Promise<Note>
  deleteNote(id: string): Promise<Note> // 404 NOT_FOUND, если repo.delete вернул null
}
export async function createRuntimeNoteService(): Promise<ReturnType<typeof createNoteService>>
// внутри: getNoteDb() → выбор адаптера по driver
```

- Контроллеры: `GET` — `listNotes()` → `map(toNoteResponseDto)`; `POST` — readBody → `assertValid(createNoteSchema, body)` → `createNote` → `toNoteResponseDto` (200, без setResponseStatus — факт §11); `DELETE [id]` — `getRouterParam(event, 'id')` → `deleteNote` → `toNoteResponseDto`.
- `toNoteResponseDto(note: Note): NoteResponseDto` живёт в `note.service.ts`, вызывается контроллерами (как в users после Task 2).

- [ ] **Step 1: Тест сервиса с фейковым портом** (Map в памяти, без БД): (a) `listNotes` возвращает сущности (`createdAt` — Date); (b) `createNote({ title: 'T' })` (без content) передаёт в порт `content: ''`; (c) `deleteNote` существующей — возвращает сущность; (d) `deleteNote('nope')` — `rejects.toMatchObject({ statusCode: 404, data: { code: 'NOT_FOUND' } })`.
- [ ] **Step 2: Запустить** — FAIL → **Step 3: реализовать** сервис и контроллеры → **Step 4: PASS** + typecheck.
- [ ] **Step 5: Commit** `feat: note service and api controllers`

### Task 10: eslint — регистрация слоя и границы

**Files:**

- Modify: `eslint.config.mjs` (+ `...layer('note')`), при необходимости `layer()`-хелпер
- Create: `layers/note/index.ts` (`export { createNoteService } from './services/note.service'; export type { CreateNoteRequestDto, NoteResponseDto } from './shared/note.dto'`)

**Interfaces:**

- Consumes: хелпер `layer(name)` (eslint.config.mjs:12).
- Produces: границы слоя note; проверка, что клиентский код не импортирует `#layers/note/services/*` (если текущий `layer()` покрывает только `server/` — добавить `services/` в запрет для app/, вместе с комментарием).

- [ ] **Step 1: Добавить** `...layer('note')` после `...layer('user')`.
- [ ] **Step 2: Изучить** `layer()`: если запрет «UI не импортирует серверное» завязан на пути `server/` — расширить на `services/` (для ОБЕИХ слоёв, т.к. users тоже переехал).
- [ ] **Step 3: Проверка**: `corepack yarn lint` — PASS; негативный тест руками: временный импорт `#layers/note/services/note.service` в app-файле → lint должен упасть (потом убрать).
- [ ] **Step 4: Commit** `chore: register note layer in eslint boundaries`

### Task 11: Клиентская feature — api и composables (TDD)

**Files:**

- Test: `app/features/notes/model/useNotes.test.ts`, `useNoteActions.test.ts`
- Create: `app/features/notes/api/note.repository.ts`, `model/useNotes.ts`, `model/useNoteActions.ts`

**Interfaces:**

- Consumes: `NoteResponseDto`/`CreateNoteRequestDto` из `#layers/note/shared/note.dto`, `api` из `#shared/api/http`, `toErrorMessage`/`toFieldErrors`/`ActionResult` из `#shared/api/errors`.
- Produces:

```ts
export function useNoteRepository() {
  return {
    getAll: () => api<NoteResponseDto[]>('/api/notes'),
    create: (input: CreateNoteRequestDto) =>
      api<NoteResponseDto>('/api/notes', { method: 'POST', body: input }),
    remove: (id: string) => api<NoteResponseDto>(`/api/notes/${id}`, { method: 'DELETE' }),
  }
}
export function useNotes() // { notes, pending, error, errorMessage, fetchNotes } — fetch в setup без await
export function useNoteActions() // { createNote(input): ActionResult<NoteResponseDto>; removeNote(id): ActionResult<NoteResponseDto> } + тосты
```

- [ ] **Step 1: Прочитать** `app/features/users/model/useUsers.test.ts` и `useUserActions.test.ts` (паттерны vi.mock/vi.hoisted/mockNuxtImport('useToast')) — перенести 1-в-1 на notes: useNotes (загрузка, ошибка → errorMessage, pending), useNoteActions (create ok/ошибка с тостами, remove ok/ошибка).
- [ ] **Step 2: Тесты → FAIL → реализация → PASS** (`corepack yarn vitest run app/features/notes`).
- [ ] **Step 3: Commit** `feat: notes client repository and composables`

### Task 12: NotesView, страница, layout (TDD)

**Files:**

- Test: `app/features/notes/ui/NotesView.test.ts`
- Create: `app/features/notes/ui/NotesView.vue`, `app/pages/notes.vue`
- Modify: `app/layouts/default.vue` (+ `{ label: 'Заметки', to: '/notes' }`)

**Interfaces:**

- Consumes: `useNotes`, `useNoteActions` (паттерн UsersView.vue — прочитать перед написанием).
- Produces: список (`ul`), UForm создания (title + content textarea), двухшаговое удаление inline (первый клик — «Удалить», второй — «Подтвердить»; отмена кликом мимо/повторным), empty-state «Заметок пока нет — создайте первую» при пустом списке, USkeleton при pending, UAlert при errorMessage.

- [ ] **Step 1: Тест по образцу `UsersView.test.ts`** (mountSuspended + registerEndpoint): (a) пустой список → виден текст «Заметок пока нет»; (b) после загрузки endpoint отдаёт 1 заметку → заголовок в списке; (c) сабмит формы → POST вызван, заметка появилась; (d) двухшаговое удаление → DELETE вызван, заметка исчезла.
- [ ] **Step 2: Тесты → FAIL → NotesView.vue + notes.vue (тонкая обёртка, как users.vue) + layout → PASS**.
- [ ] **Step 3: typecheck** — PASS.
- [ ] **Step 4: Commit** `feat: notes view with create and confirm-delete`

### Task 13: Конвенции §12 и смежные правки

**Files:**

- Modify: `agents/conventions.md` (§12 новый; раздел структуры слоя — services/ на уровне слоя + маппинг в контроллере; §9 «Чего не делать» — drizzle вне infrastructure, диалект-конструкции; факты §11 дополнить при необходимости)
- Modify: `README.md` (Стек: + drizzle/libsql/postgres/uuid; дерево структуры: layers/note, app/features/notes, services/; раздел «База данных»: env, `docker run postgres` одной командой, volume `.data`; «Как развивать» — упоминание БД-домена)
- Modify: `.env.example` (+ `NUXT_DB_DRIVER=sqlite`, `# NUXT_DATABASE_URL=` с комментарием)

**Interfaces:**

- Consumes: эскиз §12 из спеки (правила 1–9, с уточнением про singleton/uuidv7), фактический расклад из Tasks 1–12 (если что-то в реализации отличается от эскиза — пишем факт, не эскиз).

- [ ] **Step 1: Прочитать** `agents/conventions.md` (нумерацию разделов и стиль), затем внести правки. §12 включить: пары диалектных файлов, подмножество конструкций, uuidv7 (`v7` из `uuid`), фабрика-синглтон + `db` параметром, авто-миграции (фактический механизм из Task 7 + docker-копия папки), `:memory:`-тесты, postgres = typecheck+ручной smoke, `.data` gitignored + volume, mocks-флаг не влияет.
- [ ] **Step 2: README/.env.example** — по списку выше; дерево структуры должно соответствовать фактическому дереву (`find layers/note app/features/notes`).
- [ ] **Step 3: Commit** `docs: db conventions section and readme updates`

### Task 14: Финальная верификация (гейт)

**Files:** без изменений кода, только проверки и фиксы найденного.

- [ ] **Step 1: `corepack yarn check`** — lint + typecheck + все тесты PASS (единственный полный прогон).
- [ ] **Step 2: `corepack yarn build`** — успешен; проверить: `ls .output/server/node_modules/@libsql` — бинарник libsql на месте (Review Focus 4); миграции НЕ нужны в `.output` (плагин резолвит папку из cwd/docker-копии).
- [ ] **Step 3: Смок sqlite**: `node .output/server/index.mjs` в фоне; curl: `POST /api/notes` (title only) → 200 + id uuidv7; `GET /api/notes` → созданная; `DELETE /api/notes/<id>` → 200; повторный DELETE → 404 `NOT_FOUND`; `GET` без заметок → `[]`. Остановить сервер.
- [ ] **Step 4 (опционально, если docker доступен): postgres smoke**: `docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:17-alpine`; `NUXT_DB_DRIVER=postgres NUXT_DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres node .output/server/index.mjs`; тот же curl-цикл; контейнер остановить и удалить. НЕ часть done — при недоступности docker зафиксировать в отчёте (спека: typecheck + ручной smoke).
- [ ] **Step 5: `docker build` (если docker доступен)** — проверить сборку образа с миграциями (Dockerfile правится ТОЛЬКО если смок/сборка выявили проблему: копия `layers/note/infrastructure/migrations` в образ рядом с `.output`).
- [ ] **Step 6: Commit** (если есть фиксы) `fix: final gate fixes`
