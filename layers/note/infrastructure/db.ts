// layers/note/infrastructure/db.ts — единственная точка создания соединения с БД слоя note.
// Шаблон поставляется с sqlite (@libsql/client). Другой диалект — добавьте пару
// схема+репозиторий по образцу (см. §12 конвенций).
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { createClient } from '@libsql/client'
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql'

export interface NoteDbConfig {
  databaseUrl: string
}

export async function createNoteDb(config: NoteDbConfig): Promise<LibSQLDatabase> {
  // libsql не создаёт родительский каталог файла — делаем это сами (первый запуск).
  if (config.databaseUrl.startsWith('file:')) {
    mkdirSync(dirname(config.databaseUrl.slice('file:'.length)), { recursive: true })
  }
  return drizzle(createClient({ url: config.databaseUrl }))
}

// Ленивый module-level singleton: соединение создаётся один раз на процесс,
// не на запрос; кэшируем промис, чтобы параллельные запросы не создали два клиента.
let cached: Promise<LibSQLDatabase> | undefined

export function getNoteDb(): Promise<LibSQLDatabase> {
  cached ??= createNoteDb(useRuntimeConfig().db as NoteDbConfig)
  return cached
}
