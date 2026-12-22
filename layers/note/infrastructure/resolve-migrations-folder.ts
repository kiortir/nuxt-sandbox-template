// layers/note/infrastructure/resolve-migrations-folder.ts — где лежат SQL-миграции слоя.
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * Ищет папку миграций от корня запуска: в dev это исходники слоя, в docker её
 * копирует Dockerfile рядом с .output (см. §12 конвенций). cwd — DI-шов для тестов.
 */
export function resolveMigrationsFolder(options: { cwd?: string } = {}): string {
  const cwd = options.cwd ?? process.cwd()
  const candidates = [
    resolve(cwd, 'layers/note/infrastructure/migrations/sqlite'),
    // docker: копия папки миграций в образе.
    resolve(cwd, 'migrations/note/sqlite'),
  ]
  const found = candidates.find((candidate) => existsSync(candidate))
  if (!found) {
    throw new Error(`Не нашёл папку миграций note/sqlite. Проверял: ${candidates.join(', ')}`)
  }
  return found
}
