// layers/user/infrastructure/user.fixtures.ts — фикстуры типизированы как Entity
import type { User } from '#layers/user/domain/user.model'

const names = ['Анна', 'Борис', 'Вера', 'Глеб', 'Дарья']

export const userFixtures: User[] = Array.from({ length: 20 }, (_, i) => ({
  id: `user-${i + 1}`,
  email: `user${i + 1}@example.com`,
  name: `${names[i % names.length]} №${i + 1}`,
  createdAt: new Date(Date.UTC(2026, i % 12, (i % 28) + 1)),
}))
