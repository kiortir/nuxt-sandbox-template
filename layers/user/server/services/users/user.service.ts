// layers/user/server/services/users/user.service.ts
import type { User } from '#layers/user/domain/user.model'
import type { CreateUserRequestDto, UserResponseDto } from '#layers/user/shared/user.dto'
import { createMockUserRepository } from '#layers/user/infrastructure/user.mock.repository'

function toResponseDto(user: User): UserResponseDto {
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

  async function listUsers(): Promise<UserResponseDto[]> {
    const users = await repo.getAll()
    return users.map(toResponseDto)
  }

  async function createUser(input: CreateUserRequestDto): Promise<UserResponseDto> {
    const existing = await repo.findByEmail(input.email)
    if (existing) {
      throw createError({
        statusCode: 409,
        data: { code: 'EMAIL_TAKEN', message: 'Email уже занят' },
      })
    }
    const user = await repo.create({ ...input, createdAt: new Date() })
    return toResponseDto(user)
  }

  return { listUsers, createUser }
}
