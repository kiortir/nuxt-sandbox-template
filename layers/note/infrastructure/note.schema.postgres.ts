// layers/note/infrastructure/note.schema.postgres.ts — postgres-ветка схемы (drizzle).
// Пара sqlite-ветки — note.schema.ts; конструкции ограничены подмножеством обоих
// диалектов (см. §12 конвенций): пары обязаны совпадать содержимо (имена и свойства).
import { pgTable, text, timestamp } from 'drizzle-orm/pg-core'

export const notes = pgTable('notes', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  createdAt: timestamp('created_at', { mode: 'date' }).notNull(),
})
