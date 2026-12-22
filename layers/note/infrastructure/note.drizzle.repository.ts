// layers/note/infrastructure/note.drizzle.repository.ts — sqlite-ветка репозитория (drizzle).
// Пара postgres-ветки — note.drizzle.postgres.repository.ts; запросы ограничены подмножеством
// обоих диалектов (см. §12 конвенций): пары обязаны совпадать содержимо.
import { desc, eq } from 'drizzle-orm'
import type { LibSQLDatabase } from 'drizzle-orm/libsql'
import { v7 as uuidv7 } from 'uuid'
import type { NoteRepository } from '#layers/note/domain/note.port'
import { notes } from './note.schema'

export function createDrizzleNoteRepository(db: LibSQLDatabase): NoteRepository {
  return {
    async getAll() {
      return db.select().from(notes).orderBy(desc(notes.createdAt))
    },

    async findById(id) {
      const [note] = await db.select().from(notes).where(eq(notes.id, id)).limit(1)
      return note ?? null
    },

    async create(input) {
      const [note] = await db
        .insert(notes)
        .values({ ...input, id: uuidv7() })
        .returning()
      if (!note) {
        // INSERT ... RETURNING всегда возвращает вставленную строку; ветка недостижима.
        throw new Error('notes: insert вернул пустой результат')
      }
      return note
    },

    async delete(id) {
      const [note] = await db.delete(notes).where(eq(notes.id, id)).returning()
      return note ?? null
    },
  }
}
