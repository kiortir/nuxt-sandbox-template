// layers/user/infrastructure/user.mock.repository.ts — мок-адаптер: тот же порт, данные из фикстур
import type { User } from '#layers/user/domain/user.model'
import type { UserRepository } from '#layers/user/domain/user.port'
import { userFixtures } from './user.fixtures'

// Состояние на уровне модуля: переживает запросы (create → list показывает нового),
// сбрасывается перезапуском dev-сервера.
const users: User[] = structuredClone(userFixtures)

export function createMockUserRepository(): UserRepository {
  return {
    async getAll() {
      return structuredClone(users)
    },
    async findByEmail(email) {
      return users.find((u) => u.email === email) ?? null
    },
    async create(input) {
      const user: User = { ...input, id: crypto.randomUUID() }
      users.push(user)
      return structuredClone(user)
    },
  }
}
