// server/plugins/migrations.ts — применяет SQL-миграции при старте сервера.
// Плагин на уровне приложения: БД общая, миграции общие; defineNitroPlugin —
// штатный nitro-автоимпорт корневого server-контекста.
import { migrate } from 'drizzle-orm/libsql/migrator'
import { getDb } from '../database/db'
import { resolveMigrationsFolder } from '../database/resolve-migrations-folder'

export default defineNitroPlugin(async () => {
  const db = await getDb()
  await migrate(db, { migrationsFolder: resolveMigrationsFolder() })
})
