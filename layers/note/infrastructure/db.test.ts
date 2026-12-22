import { chmodSync, existsSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { sql } from 'drizzle-orm'
import { afterAll, describe, expect, it } from 'vitest'
import { createNoteDb, getNoteDb } from './db'

describe('createNoteDb', () => {
  const dir = mkdtempSync(resolve(tmpdir(), 'note-db-'))

  afterAll(() => {
    rmSync(dir, { recursive: true, force: true })
  })

  it('создаёт родительский каталог файла sqlite и выполняет запрос', async () => {
    const dbPath = resolve(dir, 'nested/x.db')

    const db = await createNoteDb({ databaseUrl: `file:${dbPath}` })

    await db.run(sql`select 1`)
    // Файл появился, а родительский каталог создала фабрика (Review Focus 1).
    expect(existsSync(dbPath)).toBe(true)
  })

  it('неудачная инициализация не отравляет синглтон: следующий вызов пробует снова', async () => {
    // Родительский каталог есть, но не writable: mkdir проходит, а createClient падает
    // ConnectionFailed (быстрый и детерминированный отказ; /proc нельзя — recursive
    // mkdir на procfs не падает, а крутится).
    const ro = resolve(dir, 'ro')
    mkdirSync(ro)
    chmodSync(ro, 0o555)
    try {
      await expect(getNoteDb({ databaseUrl: `file:${resolve(ro, 'x.db')}` })).rejects.toThrow()
    } finally {
      chmodSync(ro, 0o755)
    }

    // Сбойный промис сброшен из кэша — вызов с корректным конфигом проходит.
    const db = await getNoteDb({ databaseUrl: `file:${resolve(dir, 'retry/x.db')}` })
    await db.run(sql`select 1`)
  })
})
