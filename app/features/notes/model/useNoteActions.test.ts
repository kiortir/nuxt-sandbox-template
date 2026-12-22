import type { NoteResponseDto } from '#layers/note/shared/note.dto'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FetchError } from 'ofetch'
import { useNoteActions } from './useNoteActions'

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  remove: vi.fn(),
  toast: { add: vi.fn() },
}))

// Путь — строка-в-строку с импортом в useNoteActions.ts, иначе мок не сработает.
vi.mock('../api/note.repository', () => ({ useNoteRepository: () => mocks }))

// Автоимпорт (useToast) мокается только так: mockNuxtImport превращается в vi.mock реального модуля.
mockNuxtImport('useToast', () => () => mocks.toast)

const note: NoteResponseDto = {
  id: 'note-1',
  title: 'Первая',
  content: 'Текст',
  createdAt: '2026-01-01T00:00:00.000Z',
}

/** Ошибка такой, какую ofetch делает из ответа Nitro: контракт вложен в data. */
function validationError(): FetchError {
  const error = new FetchError('[POST] "/api/notes": 400')
  Object.defineProperty(error, 'data', {
    value: {
      statusCode: 400,
      data: {
        code: 'VALIDATION',
        message: 'Некорректные данные',
        fields: { title: 'Обязательное поле' },
      },
    },
  })
  return error
}

describe('useNoteActions', () => {
  beforeEach(() => {
    mocks.create.mockReset()
    mocks.remove.mockReset()
    mocks.toast.add.mockReset()
  })

  it('create успех: данные и тост, ошибок нет', async () => {
    mocks.create.mockResolvedValue(note)

    const result = await useNoteActions().createNote({ title: 'Первая', content: 'Текст' })

    expect(result).toEqual({ ok: true, data: note })
    expect(mocks.toast.add).toHaveBeenCalledWith({ title: 'Заметка создана', color: 'success' })
  })

  it('create ошибка сервера: ok:false с ошибками полей, тост с сообщением из контракта', async () => {
    mocks.create.mockRejectedValue(validationError())

    const result = await useNoteActions().createNote({ title: '' })

    expect(result).toEqual({
      ok: false,
      errors: [{ name: 'title', message: 'Обязательное поле' }],
    })
    expect(mocks.toast.add).toHaveBeenCalledWith({
      title: 'Не удалось создать заметку',
      description: 'Некорректные данные',
      color: 'error',
    })
  })

  it('create сетевая ошибка без контракта: ok:false без ошибок полей, запасное сообщение', async () => {
    mocks.create.mockRejectedValue(new Error('Сервер недоступен'))

    const result = await useNoteActions().createNote({ title: 'Первая' })

    expect(result).toEqual({ ok: false, errors: undefined })
    expect(mocks.toast.add).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'Сервер недоступен', color: 'error' }),
    )
  })

  it('remove успех: данные и тост', async () => {
    mocks.remove.mockResolvedValue(note)

    const result = await useNoteActions().removeNote('note-1')

    expect(result).toEqual({ ok: true, data: note })
    expect(mocks.remove).toHaveBeenCalledWith('note-1')
    expect(mocks.toast.add).toHaveBeenCalledWith({ title: 'Заметка удалена', color: 'success' })
  })

  it('remove ошибка: ok:false, тост с сообщением из контракта (404 NOT_FOUND)', async () => {
    const error = new FetchError('[DELETE] "/api/notes/nope": 404')
    Object.defineProperty(error, 'data', {
      value: { statusCode: 404, data: { code: 'NOT_FOUND', message: 'Заметка nope не найдена' } },
    })
    mocks.remove.mockRejectedValue(error)

    const result = await useNoteActions().removeNote('nope')

    expect(result).toEqual({ ok: false, errors: undefined })
    expect(mocks.toast.add).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'Заметка nope не найдена', color: 'error' }),
    )
  })
})
