import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { sql } from 'drizzle-orm'
import type { LibSQLDatabase } from 'drizzle-orm/libsql'
import { afterAll, describe, expect, it } from 'vitest'
import { createDb, getDb } from './db'

describe('createDb', () => {
  const dir = mkdtempSync(resolve(tmpdir(), 'shared-db-'))
  // $client появляется в пересечении из возврата drizzle(), а createDb/getDb
  // декларируют голый LibSQLDatabase; для уборки достаточно close().
  type DbWithClient = LibSQLDatabase & { $client: { close(): void } }
  // Windows: rmSync не удалит каталог с открытым sqlite-файлом (EPERM) —
  // перед уборкой закрываем всех созданных клиентов.
  const openedClients: DbWithClient[] = []

  afterAll(() => {
    for (const db of openedClients) {
      db.$client.close()
    }
    rmSync(dir, { recursive: true, force: true })
  })

  it('создаёт родительский каталог файла sqlite и выполняет запрос', async () => {
    const dbPath = resolve(dir, 'nested/x.db')

    const db = (await createDb({ databaseUrl: `file:${dbPath}` })) as DbWithClient
    openedClients.push(db)

    await db.run(sql`select 1`)
    // Файл появился, а родительский каталог создала фабрика (Review Focus 1).
    expect(existsSync(dbPath)).toBe(true)
  })

  it('неудачная инициализация не отравляет синглтон: следующий вызов пробует снова', async () => {
    // Файл занимает место каталога в пути: recursive mkdir падает одинаково
    // на всех ОС (ENOTDIR), соединение не открывается — быстрый и
    // детерминированный отказ. chmod-каталог в 0o555 не годится: на Windows
    // атрибут read-only не запрещает создание файлов, а удаление открытого
    // файла ломает уборку в afterAll.
    const notADir = resolve(dir, 'not-a-dir')
    writeFileSync(notADir, '')
    await expect(getDb({ databaseUrl: `file:${resolve(notADir, 'x.db')}` })).rejects.toThrow()

    // Сбойный промис сброшен из кэша — вызов с корректным конфигом проходит.
    const db = (await getDb({ databaseUrl: `file:${resolve(dir, 'retry/x.db')}` })) as DbWithClient
    openedClients.push(db)
    await db.run(sql`select 1`)
  })
})
