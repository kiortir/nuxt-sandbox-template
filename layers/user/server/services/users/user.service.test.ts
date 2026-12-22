import { describe, expect, it } from 'vitest'
import { userFixtures } from '#layers/user/infrastructure/user.fixtures'
import { createUserService } from './user.service'

describe('createUserService', () => {
  it('listUsers возвращает внешние DTO, а не Entity', async () => {
    const users = await createUserService().listUsers()

    expect(users).toHaveLength(userFixtures.length)
    expect(users[0]).toEqual({
      id: 'user-1',
      email: 'user1@example.com',
      name: 'Анна №1',
      createdAt: userFixtures[0].createdAt.toISOString(),
    })
  })

  it('createUser создаёт пользователя (happy path)', async () => {
    const created = await createUserService().createUser({
      email: 'new@example.com',
      name: 'Новый',
    })

    expect(created).toMatchObject({ email: 'new@example.com', name: 'Новый' })
    expect(created.id).not.toBe('')
    expect(Number.isNaN(Date.parse(created.createdAt))).toBe(false)
  })

  it('createUser на занятом email бросает 409 EMAIL_TAKEN', async () => {
    const input = { email: 'user1@example.com', name: 'Дубль' }

    await expect(createUserService().createUser(input)).rejects.toMatchObject({
      statusCode: 409,
      data: { code: 'EMAIL_TAKEN' },
    })
  })
})
