import { describe, expect, it } from 'vitest'
import { userFixtures } from '#layers/user/infrastructure/user.fixtures'
import { createUserService } from './user.service'

describe('createUserService', () => {
  it('listUsers возвращает сущности домена, а не DTO', async () => {
    const users = await createUserService().listUsers()

    expect(users).toHaveLength(userFixtures.length)
    const first = users[0]
    expect(first).toEqual(userFixtures[0])
    expect(first?.createdAt).toBeInstanceOf(Date)
  })

  it('createUser создаёт пользователя (happy path)', async () => {
    const user = await createUserService().createUser({
      email: 'new@example.com',
      name: 'Новый',
    })

    expect(user).toMatchObject({ email: 'new@example.com', name: 'Новый' })
    expect(user.id).not.toBe('')
    expect(user.createdAt).toBeInstanceOf(Date)
  })

  it('createUser на занятом email бросает 409 EMAIL_TAKEN', async () => {
    const input = { email: 'user1@example.com', name: 'Дубль' }

    await expect(createUserService().createUser(input)).rejects.toMatchObject({
      statusCode: 409,
      data: { code: 'EMAIL_TAKEN' },
    })
  })
})
