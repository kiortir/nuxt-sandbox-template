import { resolve } from 'node:path'
import { createClient } from '@libsql/client'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { createDrizzleNoteRepository } from './note.drizzle.repository'
import { notes } from './note.schema'
import type { NoteRepository } from '#layers/note/domain/note.port'

const client = createClient({ url: ':memory:' })
const db = drizzle(client)
// Миграции те же, что применяет nitro-плагин на старте сервера; cwd тестов — корень репо.
const migrationsFolder = resolve(process.cwd(), 'layers/note/infrastructure/migrations/sqlite')

let repo: NoteRepository

beforeAll(async () => {
  await migrate(db, { migrationsFolder })
  repo = createDrizzleNoteRepository(db)
})

beforeEach(async () => {
  await db.delete(notes)
})

describe('createDrizzleNoteRepository (sqlite :memory:)', () => {
  it('create → getAll возвращает сохранённую заметку с createdAt как Date', async () => {
    const createdAt = new Date('2026-12-22T10:00:00Z')
    await repo.create({ title: 'Первая', content: 'Текст', createdAt })

    const all = await repo.getAll()

    expect(all).toHaveLength(1)
    expect(all[0]?.title).toBe('Первая')
    expect(all[0]?.content).toBe('Текст')
    expect(all[0]?.createdAt).toBeInstanceOf(Date)
    expect(all[0]?.createdAt.toISOString()).toBe(createdAt.toISOString())
  })

  it('findById находит по id, по чужому id возвращает null', async () => {
    const created = await repo.create({ title: 'Заметка', content: '', createdAt: new Date() })

    expect((await repo.findById(created.id))?.title).toBe('Заметка')
    expect(await repo.findById('нет-такого')).toBeNull()
  })

  it('delete возвращает удалённую заметку, повторный delete — null', async () => {
    const created = await repo.create({ title: 'На удаление', content: '', createdAt: new Date() })

    const removed = await repo.delete(created.id)
    expect(removed?.id).toBe(created.id)
    expect(await repo.delete(created.id)).toBeNull()
    expect(await repo.findById(created.id)).toBeNull()
  })

  it('create генерирует id в формате uuidv7', async () => {
    const created = await repo.create({ title: 'id', content: '', createdAt: new Date() })

    expect(created.id).toHaveLength(36)
    expect(created.id[14]).toBe('7') // version-нибл uuidv7
    expect(['8', '9', 'a', 'b']).toContain(created.id[19]) // variant
  })
})
