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

  it('sqlite: создаёт родительский каталог файла и выполняет запрос', async () => {
    const dbPath = resolve(dir, 'nested/x.db')

    const instance = await createNoteDb({ driver: 'sqlite', databaseUrl: `file:${dbPath}` })

    expect(instance.driver).toBe('sqlite')
    if (instance.driver !== 'sqlite') {
      throw new Error('ожидали sqlite-ветку объединения')
    }
    await instance.db.run(sql`select 1`)
    // Файл появился, а родительский каталог создала фабрика (Review Focus 1).
    expect(existsSync(dbPath)).toBe(true)
  })

  it('postgres: пустой databaseUrl бросает понятную ошибку', async () => {
    await expect(createNoteDb({ driver: 'postgres', databaseUrl: '' })).rejects.toThrow(
      /NUXT_DATABASE_URL/,
    )
  })
})
