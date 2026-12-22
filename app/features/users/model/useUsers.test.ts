import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { UserResponseDto } from '#layers/user/shared/user.dto'
import { useUsers } from './useUsers'

// Путь — строка-в-строку с импортом в useUsers.ts, иначе мок не сработает.
const mocks = vi.hoisted(() => ({ getAll: vi.fn() }))

vi.mock('../api/user.repository', () => ({ useUserRepository: () => mocks }))

const dto = (id: string): UserResponseDto => ({
  id,
  email: `${id}@example.com`,
  name: id,
  createdAt: '2026-01-01T00:00:00.000Z',
})

describe('useUsers', () => {
  beforeEach(() => {
    mocks.getAll.mockReset()
  })

  it('загружает список вызовом в setup: pending → данные, без ошибки', async () => {
    mocks.getAll.mockResolvedValue([dto('user-1'), dto('user-2')])
    const state = useUsers()

    expect(state.pending.value).toBe(true)
    await flushPromises()

    expect(state.pending.value).toBe(false)
    expect(state.users.value).toEqual([dto('user-1'), dto('user-2')])
    expect(state.error.value).toBeNull()
    expect(state.errorMessage.value).toBe('')
  })

  it('ошибку загрузки складывает в error и errorMessage', async () => {
    mocks.getAll.mockRejectedValue(new Error('Сервер недоступен'))
    const state = useUsers()

    await flushPromises()

    expect(state.pending.value).toBe(false)
    expect(state.users.value).toEqual([])
    expect(state.errorMessage.value).toBe('Сервер недоступен')
  })

  it('fetchUsers перечитывает данные после мутации', async () => {
    mocks.getAll.mockResolvedValue([dto('user-1')])
    const state = useUsers()
    await flushPromises()

    mocks.getAll.mockResolvedValue([dto('user-1'), dto('user-3')])
    await state.fetchUsers()

    expect(state.users.value).toHaveLength(2)
    expect(mocks.getAll).toHaveBeenCalledTimes(2)
  })
})
