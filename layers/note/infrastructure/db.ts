// layers/note/infrastructure/db.ts — единственная точка создания соединения с БД слоя note.
// Sqlite по умолчанию (@libsql/client), postgres по конфигу (postgres.js). См. §12 конвенций.
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { createClient } from '@libsql/client'
import { drizzle as drizzleLibsql, type LibSQLDatabase } from 'drizzle-orm/libsql'
import { drizzle as drizzlePg, type PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'

/** Дискриминированное объединение: диалектные типы db не смешиваются. */
export type NoteDb =
  { driver: 'sqlite'; db: LibSQLDatabase } | { driver: 'postgres'; db: PostgresJsDatabase }

export interface NoteDbConfig {
  driver: 'sqlite' | 'postgres'
  databaseUrl: string
}

export async function createNoteDb(config: NoteDbConfig): Promise<NoteDb> {
  if (config.driver === 'postgres') {
    if (!config.databaseUrl) {
      throw new Error('NUXT_DATABASE_URL обязателен для драйвера postgres')
    }
    return { driver: 'postgres', db: drizzlePg(postgres(config.databaseUrl)) }
  }

  // libsql не создаёт родительский каталог файла — делаем это сами (первый запуск).
  if (config.databaseUrl.startsWith('file:')) {
    mkdirSync(dirname(config.databaseUrl.slice('file:'.length)), { recursive: true })
  }
  return { driver: 'sqlite', db: drizzleLibsql(createClient({ url: config.databaseUrl })) }
}

// Ленивый module-level singleton: соединение/пул создаётся один раз на процесс,
// не на запрос; кэшируем промис, чтобы параллельные запросы не создали два пула.
let cached: Promise<NoteDb> | undefined

export function getNoteDb(): Promise<NoteDb> {
  cached ??= createNoteDb(useRuntimeConfig().db as NoteDbConfig)
  return cached
}
