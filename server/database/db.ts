// server/database/db.ts — единственная точка создания соединения с БД приложения.
// База общая для всех БД-доменов, поэтому фабрика живёт на уровне приложения,
// а не в слое. Шаблон поставляется с sqlite (@libsql/client); другой диалект —
// добавьте пару схема+репозиторий в слой по образцу (см. §12 конвенций).
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { createClient } from '@libsql/client'
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql'

export interface DbConfig {
  databaseUrl: string
}

export async function createDb(config: DbConfig): Promise<LibSQLDatabase> {
  // libsql не создаёт родительский каталог файла — делаем это сами (первый запуск).
  if (config.databaseUrl.startsWith('file:')) {
    mkdirSync(dirname(config.databaseUrl.slice('file:'.length)), { recursive: true })
  }
  return drizzle(createClient({ url: config.databaseUrl }))
}

// Ленивый module-level singleton: соединение создаётся один раз на процесс,
// не на запрос; кэшируем промис, чтобы параллельные запросы не создали два клиента.
// config — DI-шов для тестов; в рантайме вызывается без аргумента.
let cached: Promise<LibSQLDatabase> | undefined

export function getDb(
  config: DbConfig = useRuntimeConfig().db as DbConfig,
): Promise<LibSQLDatabase> {
  // Сброс кэша при отказе: неудачная инициализация не должна отравлять синглтон
  // навсегда — следующий вызов пробует создать соединение заново.
  cached ??= createDb(config).catch((error: unknown) => {
    cached = undefined
    throw error
  })
  return cached
}
