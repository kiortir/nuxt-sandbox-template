import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { NoteResponseDto } from '#layers/note/shared/note.dto'
import { useNotes } from './useNotes'

// Путь — строка-в-строку с импортом в useNotes.ts, иначе мок не сработает.
const mocks = vi.hoisted(() => ({ getAll: vi.fn() }))

vi.mock('../api/note.repository', () => ({ useNoteRepository: () => mocks }))

const dto = (id: string): NoteResponseDto => ({
  id,
  title: `Заметка ${id}`,
  content: 'Текст',
  createdAt: '2026-01-01T00:00:00.000Z',
})

describe('useNotes', () => {
  beforeEach(() => {
    mocks.getAll.mockReset()
  })

  it('загружает список вызовом в setup: pending → данные, без ошибки', async () => {
    mocks.getAll.mockResolvedValue([dto('note-1'), dto('note-2')])
    const state = useNotes()

    expect(state.pending.value).toBe(true)
    await flushPromises()

    expect(state.pending.value).toBe(false)
    expect(state.notes.value).toEqual([dto('note-1'), dto('note-2')])
    expect(state.error.value).toBeNull()
    expect(state.errorMessage.value).toBe('')
  })

  it('ошибку загрузки складывает в error и errorMessage', async () => {
    mocks.getAll.mockRejectedValue(new Error('Сервер недоступен'))
    const state = useNotes()

    await flushPromises()

    expect(state.pending.value).toBe(false)
    expect(state.notes.value).toEqual([])
    expect(state.errorMessage.value).toBe('Сервер недоступен')
  })

  it('fetchNotes перечитывает данные после мутации', async () => {
    mocks.getAll.mockResolvedValue([dto('note-1')])
    const state = useNotes()
    await flushPromises()

    mocks.getAll.mockResolvedValue([dto('note-1'), dto('note-3')])
    await state.fetchNotes()

    expect(state.notes.value).toHaveLength(2)
    expect(mocks.getAll).toHaveBeenCalledTimes(2)
  })
})
