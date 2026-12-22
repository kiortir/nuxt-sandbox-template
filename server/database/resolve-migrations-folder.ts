// server/database/resolve-migrations-folder.ts — где лежат SQL-миграции приложения.
// База одна, миграции общие: одна папка, один журнал (__drizzle_migrations).
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * Ищет папку миграций от корня запуска: в dev это исходники приложения, в docker её
 * копирует Dockerfile рядом с .output (см. §12 конвенций). cwd — DI-шов для тестов.
 */
export function resolveMigrationsFolder(options: { cwd?: string } = {}): string {
  const cwd = options.cwd ?? process.cwd()
  const candidates = [
    resolve(cwd, 'server/database/migrations/sqlite'),
    // docker: копия папки миграций в образе.
    resolve(cwd, 'migrations/sqlite'),
  ]
  const found = candidates.find((candidate) => existsSync(candidate))
  if (!found) {
    throw new Error(`Не нашёл папку миграций sqlite. Проверял: ${candidates.join(', ')}`)
  }
  return found
}
