// layers/note/server/plugins/migrations.ts — применяет SQL-миграции слоя при старте сервера.
import { migrate } from 'drizzle-orm/libsql/migrator'
import { getNoteDb } from '#layers/note/infrastructure/db'
import { resolveMigrationsFolder } from '#layers/note/infrastructure/resolve-migrations-folder'

export default defineNitroPlugin(async () => {
  const db = await getNoteDb()
  await migrate(db, { migrationsFolder: resolveMigrationsFolder() })
})
