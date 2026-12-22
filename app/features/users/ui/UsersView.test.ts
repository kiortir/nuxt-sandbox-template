import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { describe, expect, it, vi } from 'vitest'
import UsersView from './UsersView.vue'

// Серверные роуты layers/* в vitest-окружении не смонтированы (см. факты в
// agents/conventions.md) — endpoint регистрируется синтетически, как в правиле 24.
registerEndpoint('/api/users', () => [
  {
    id: 'user-1',
    name: 'Анна №1',
    email: 'user1@example.com',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'user-2',
    name: 'Борис №2',
    email: 'user2@example.com',
    createdAt: '2026-02-02T00:00:00.000Z',
  },
])

describe('UsersView', () => {
  it('содержит форму создания (UForm с полями email и name)', async () => {
    const wrapper = await mountSuspended(UsersView)

    expect(wrapper.findComponent({ name: 'UForm' }).exists()).toBe(true)
    expect(wrapper.findAllComponents({ name: 'UInput' })).toHaveLength(2)
  })

  it('после загрузки рендерит список пользователей', async () => {
    const wrapper = await mountSuspended(UsersView)
    await vi.waitFor(() => expect(wrapper.findAll('li')).toHaveLength(2))

    expect(wrapper.text()).toContain('Анна №1 — user1@example.com')
    expect(wrapper.text()).toContain('Борис №2 — user2@example.com')
  })
})
