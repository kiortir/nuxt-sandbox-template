// layers/note/server/plugins/migrations.ts — применяет SQL-миграции слоя при старте сервера.
// Папка миграций ищется от process.cwd(): в dev это исходники слоя, в docker её копирует
// Dockerfile рядом с .output (см. §12 конвенций).
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { getNoteDb } from '#layers/note/infrastructure/db'

function resolveMigrationsFolder(): string {
  const candidates = [
    resolve(process.cwd(), 'layers/note/infrastructure/migrations/sqlite'),
    // docker: копия папки миграций в образе.
    resolve(process.cwd(), 'migrations/note/sqlite'),
  ]
  const found = candidates.find((path) => existsSync(path))
  if (!found) {
    throw new Error(`Не нашёл папку миграций note/sqlite. Проверял: ${candidates.join(', ')}`)
  }
  return found
}

export default defineNitroPlugin(async () => {
  const db = await getNoteDb()
  await migrate(db, { migrationsFolder: resolveMigrationsFolder() })
})
