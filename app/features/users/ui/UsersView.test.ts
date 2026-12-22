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
  it('кнопка «Создать» открывает модалку с формой из двух полей', async () => {
    const wrapper = await mountSuspended(UsersView)

    const createButton = wrapper.findAll('button').find((b) => b.text() === 'Создать')
    expect(createButton).toBeDefined()
    await createButton?.trigger('click')

    // Модалка телепортируется в body — форма ищется по документу, не в wrapper.
    await vi.waitFor(() => expect(document.body.querySelector('form')).toBeTruthy())
    expect(document.body.querySelectorAll('input')).toHaveLength(2)
  })

  it('после загрузки рендерит пользователей в таблице', async () => {
    const wrapper = await mountSuspended(UsersView)
    await vi.waitFor(() => expect(wrapper.findAll('tbody tr')).toHaveLength(2))

    const firstRow = wrapper.findAll('tbody tr')[0]
    expect(firstRow?.text()).toContain('Анна №1')
    expect(firstRow?.text()).toContain('user1@example.com')
  })
})
