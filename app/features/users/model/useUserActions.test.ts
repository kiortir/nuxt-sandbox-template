// app/features/users/model/useUserActions.test.ts
import type { UserResponseDto } from '#layers/user/shared/user.dto'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FetchError } from 'ofetch'
import { useUserActions } from './useUserActions'

const mocks = vi.hoisted(() => ({ create: vi.fn(), toast: { add: vi.fn() } }))

// Путь — строка-в-строку с импортом в useUserActions.ts, иначе мок не сработает.
vi.mock('../api/user.repository', () => ({ useUserRepository: () => mocks }))

// Автоимпорт (useToast) мокается только так: mockNuxtImport превращается в vi.mock реального модуля.
mockNuxtImport('useToast', () => () => mocks.toast)

const user: UserResponseDto = {
  id: 'user-1',
  email: 'anna@example.com',
  name: 'Анна',
  createdAt: '2026-01-01T00:00:00.000Z',
}

/** Ошибка такой, какую ofetch делает из ответа Nitro: контракт вложен в data. */
function validationError(): FetchError {
  const error = new FetchError('[POST] "/api/users": 400')
  Object.defineProperty(error, 'data', {
    value: {
      statusCode: 400,
      data: {
        code: 'VALIDATION',
        message: 'Некорректные данные',
        fields: { email: 'Некорректный email' },
      },
    },
  })
  return error
}

describe('useUserActions', () => {
  beforeEach(() => {
    mocks.create.mockReset()
    mocks.toast.add.mockReset()
  })

  it('успех: данные и тост, ошибок нет', async () => {
    mocks.create.mockResolvedValue(user)

    const result = await useUserActions().createUser({ email: 'anna@example.com', name: 'Анна' })

    expect(result).toEqual({ ok: true, data: user })
    expect(mocks.toast.add).toHaveBeenCalledWith({ title: 'Пользователь создан', color: 'success' })
  })

  it('ошибка сервера: ok:false с ошибками полей, тост с сообщением из контракта', async () => {
    mocks.create.mockRejectedValue(validationError())

    const result = await useUserActions().createUser({ email: 'bad', name: 'Анна' })

    expect(result).toEqual({
      ok: false,
      errors: [{ name: 'email', message: 'Некорректный email' }],
    })
    expect(mocks.toast.add).toHaveBeenCalledWith({
      title: 'Не удалось создать пользователя',
      description: 'Некорректные данные',
      color: 'error',
    })
  })

  it('сетевая ошибка без контракта: ok:false без ошибок полей, запасное сообщение', async () => {
    mocks.create.mockRejectedValue(new Error('Сервер недоступен'))

    const result = await useUserActions().createUser({ email: 'anna@example.com', name: 'Анна' })

    expect(result).toEqual({ ok: false, errors: undefined })
    expect(mocks.toast.add).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'Сервер недоступен', color: 'error' }),
    )
  })
})
