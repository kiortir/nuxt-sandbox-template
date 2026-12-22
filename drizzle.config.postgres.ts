import { defineConfig } from 'drizzle-kit'

// Схема и SQL-миграции postgres-ветки слоя note.
export default defineConfig({
  dialect: 'postgresql',
  schema: './layers/note/infrastructure/note.schema.postgres.ts',
  out: './layers/note/infrastructure/migrations/postgres',
})
