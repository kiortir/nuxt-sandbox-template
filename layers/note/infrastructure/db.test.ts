import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { sql } from 'drizzle-orm'
import { afterAll, describe, expect, it } from 'vitest'
import { createNoteDb } from './db'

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
})
