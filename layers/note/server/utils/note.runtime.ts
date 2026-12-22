// layers/note/server/utils/note.runtime.ts — сборка сервиса на реальном соединении.
// Живёт в server-контексте слоя (nitro-автоимпорт делает createRuntimeNoteService
// доступной в server/api без импорта): соединение общее для приложения
// (server/database/db.ts), а из services/ его импортировать нельзя — серверные
// файлы исключены из клиентского tsconfig-проекта.
import { createDrizzleNoteRepository } from '#layers/note/infrastructure/note.drizzle.repository'
import { createNoteService } from '#layers/note/services/note.service'
// Относительный путь: алиасы ~ и @ внутри слоя запрещены (границы слоя).
import { getDb } from '../../../../server/database/db'

let runtimeService: ReturnType<typeof createNoteService> | undefined

/** Сервис на реальном соединении: адаптер выбирается по конфигу БД. */
export async function createRuntimeNoteService(): Promise<ReturnType<typeof createNoteService>> {
  // Соединение — синглтон; сервис с адаптером над ним тоже создаётся один раз.
  runtimeService ??= createNoteService(createDrizzleNoteRepository(await getDb()))
  return runtimeService
}
