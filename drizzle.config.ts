import { defineConfig } from 'drizzle-kit'

// Схема и SQL-миграции sqlite-ветки слоя note.
export default defineConfig({
  dialect: 'sqlite',
  schema: './layers/note/infrastructure/note.schema.ts',
  out: './layers/note/infrastructure/migrations/sqlite',
})
