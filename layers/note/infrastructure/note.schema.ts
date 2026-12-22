// layers/note/infrastructure/note.schema.ts — sqlite-ветка схемы (drizzle).
// Пара postgres-ветки — note.schema.postgres.ts; конструкции ограничены подмножеством
// обоих диалектов (см. §12 конвенций): пары обязаны совпадать содержимо.
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const notes = sqliteTable('notes', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
})
