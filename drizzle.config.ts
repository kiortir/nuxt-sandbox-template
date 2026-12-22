import { defineConfig } from 'drizzle-kit'

// База общая: один журнал миграций на приложение. Схемы БД-доменов собираются
// здесь — новый БД-слой добавляет свой *.schema.ts в schema, SQL попадает в
// общую папку server/database/migrations/sqlite.
export default defineConfig({
  dialect: 'sqlite',
  schema: ['./layers/note/infrastructure/note.schema.ts'],
  out: './server/database/migrations/sqlite',
})
