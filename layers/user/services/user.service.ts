import type { User } from '#layers/user/domain/user.model'
import type { CreateUserRequestDto, UserResponseDto } from '#layers/user/shared/user.dto'
import { createMockUserRepository } from '#layers/user/infrastructure/user.mock.repository'

/** Сущность → Response DTO. Вызывается в контроллере, не внутри сервиса. */
export function toUserResponseDto(user: User): UserResponseDto {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt.toISOString(),
  }
}

export function createUserService() {
  // Демо-режим: адаптер — мок. При переходе на реальный бэкенд заменяется на createUserRepository()
  // (см. «Моки и конвертация к реальным данным»).
  const repo = createMockUserRepository()

  async function listUsers(): Promise<User[]> {
    return repo.getAll()
  }

  async function createUser(input: CreateUserRequestDto): Promise<User> {
    const existing = await repo.findByEmail(input.email)
    if (existing) {
      throw createError({
        statusCode: 409,
        data: { code: 'EMAIL_TAKEN', message: 'Email уже занят' },
      })
    }
    return repo.create({ ...input, createdAt: new Date() })
  }

  return { listUsers, createUser }
}
