// layers/note/infrastructure/note.schema.ts — sqlite-схема (drizzle).
// Другой диалект — добавьте пару <name>.schema.<dialect>.ts с теми же колонками; конструкции
// держите на подмножестве обоих диалектов (см. §12 конвенций).
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const notes = sqliteTable('notes', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
})
