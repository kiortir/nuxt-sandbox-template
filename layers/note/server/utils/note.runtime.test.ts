import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createRuntimeNoteService } from './note.runtime'

const runtimeMocks = vi.hoisted(() => ({
  getDb: vi.fn(),
  createDrizzleNoteRepository: vi.fn(),
}))

// Пути — строка-в-строку с импортами в note.runtime.ts, иначе мок не сработает.
vi.mock('../../../../server/database/db', () => ({ getDb: runtimeMocks.getDb }))
vi.mock('#layers/note/infrastructure/note.drizzle.repository', () => ({
  createDrizzleNoteRepository: runtimeMocks.createDrizzleNoteRepository,
}))

describe('createRuntimeNoteService', () => {
  beforeEach(() => {
    runtimeMocks.getDb.mockReset()
    runtimeMocks.createDrizzleNoteRepository.mockReset()
  })

  it('кэшируется: соединение и адаптер создаются один раз', async () => {
    const repo = { getAll: vi.fn(), findById: vi.fn(), create: vi.fn(), delete: vi.fn() }
    runtimeMocks.getDb.mockResolvedValue({ marker: 'db' })
    runtimeMocks.createDrizzleNoteRepository.mockReturnValue(repo)

    const a = await createRuntimeNoteService()
    const b = await createRuntimeNoteService()

    expect(runtimeMocks.getDb).toHaveBeenCalledTimes(1)
    expect(runtimeMocks.createDrizzleNoteRepository).toHaveBeenCalledTimes(1)
    expect(b).toBe(a)
  })
})
