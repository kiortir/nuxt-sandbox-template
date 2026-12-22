import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import NotesView from './NotesView.vue'

// Серверные роуты layers/* в vitest-окружении не смонтированы (см. факты в
// agents/conventions.md) — endpoints регистрируются синтетически, как в правиле 24.
// Важно: реестр читается с конца, хендлер без method матчит ЛЮБОЙ метод —
// поэтому каждый GET-override обязан указывать method: 'GET'.
const noteDto = {
  id: 'note-1',
  title: 'Первая заметка',
  content: 'Текст',
  createdAt: '2026-01-01T00:00:00.000Z',
}

let postedNotes: Record<string, unknown>[] = []
let deletedIds: string[] = []
const storedNotes: (typeof noteDto)[] = []

// GET по умолчанию — пустой список (для теста empty-state).
registerEndpoint('/api/notes', { method: 'GET', handler: () => storedNotes })
registerEndpoint('/api/notes', {
  method: 'POST',
  handler: () => {
    postedNotes.push({ title: 'Первая заметка' })
    storedNotes.push({ ...noteDto })
    return { ...noteDto }
  },
})
// Динамические пути реестр не матчит (только точные) — регистрируем точный URL.
registerEndpoint('/api/notes/note-1', {
  method: 'DELETE',
  handler: (event) => {
    deletedIds.push(event.path.split('/').pop() as string)
    const index = storedNotes.findIndex((n) => n.id === 'note-1')
    if (index >= 0) {
      storedNotes.splice(index, 1)
    }
    return { ...noteDto }
  },
})

describe('NotesView', () => {
  beforeEach(() => {
    postedNotes = []
    deletedIds = []
    storedNotes.splice(0)
  })

  it('пустой список показывает empty-state', async () => {
    const wrapper = await mountSuspended(NotesView)
    await vi.waitFor(() => expect(wrapper.text()).toContain('Заметок пока нет'))
  })

  it('после загрузки рендерит заметки в списке', async () => {
    storedNotes.push({ ...noteDto })
    const wrapper = await mountSuspended(NotesView)

    await vi.waitFor(() => expect(wrapper.findAll('li')).toHaveLength(1))
    expect(wrapper.text()).toContain('Первая заметка')
  })

  it('сабмит формы вызывает POST и показывает новую заметку', async () => {
    const wrapper = await mountSuspended(NotesView)

    await wrapper.find('input[type="text"]').setValue('Первая заметка')
    await wrapper.find('textarea').setValue('Текст')
    await wrapper.find('form').trigger('submit')
    await vi.waitFor(() => expect(postedNotes).toHaveLength(1))
    await vi.waitFor(() => expect(wrapper.findAll('li')).toHaveLength(1))

    expect(wrapper.text()).toContain('Первая заметка')
  })

  it('удаление в два клика: второй клик вызывает DELETE, заметка исчезает', async () => {
    storedNotes.push({ ...noteDto })
    const wrapper = await mountSuspended(NotesView)
    await vi.waitFor(() => expect(wrapper.findAll('li')).toHaveLength(1))

    const deleteButton = wrapper.findAll('button').find((b) => b.text() === 'Удалить')
    expect(deleteButton).toBeDefined()
    await deleteButton?.trigger('click')

    // Первый клик — только подтверждение: DELETE ещё не вызван.
    expect(deletedIds).toHaveLength(0)
    const confirmButton = wrapper.findAll('button').find((b) => b.text() === 'Подтвердить')
    expect(confirmButton).toBeDefined()
    await confirmButton?.trigger('click')

    await vi.waitFor(() => expect(deletedIds).toEqual(['note-1']))
    await vi.waitFor(() => expect(wrapper.text()).toContain('Заметок пока нет'))
  })

  // Регрессия (ревью ветки): mountSuspended монтирует в detached-контейнер —
  // document-listener не срабатывает, и баг был невидим. attachTo(document.body)
  // воспроизводит реальный порядок событий: клик по кнопке доходит и до document.
  it('первый клик по «Удалить» открывает подтверждение (document-listener не отменяет клик по кнопке)', async () => {
    storedNotes.push({ ...noteDto })
    const wrapper = await mountSuspended(NotesView, { attachTo: document.body })
    await vi.waitFor(() => expect(wrapper.findAll('li')).toHaveLength(1))

    const deleteButton = wrapper.findAll('button').find((b) => b.text() === 'Удалить')
    expect(deleteButton).toBeDefined()
    await deleteButton?.trigger('click')

    await vi.waitFor(() =>
      expect(wrapper.findAll('button').some((b) => b.text() === 'Подтвердить')).toBe(true),
    )
    expect(deletedIds).toHaveLength(0)
    wrapper.unmount()
  })

  it('клик мимо кнопки отменяет подтверждение и не удаляет', async () => {
    storedNotes.push({ ...noteDto })
    const wrapper = await mountSuspended(NotesView, { attachTo: document.body })
    await vi.waitFor(() => expect(wrapper.findAll('li')).toHaveLength(1))

    const deleteButton = wrapper.findAll('button').find((b) => b.text() === 'Удалить')
    await deleteButton?.trigger('click')
    await vi.waitFor(() =>
      expect(wrapper.findAll('button').some((b) => b.text() === 'Подтвердить')).toBe(true),
    )

    document.body.click()
    await vi.waitFor(() =>
      expect(wrapper.findAll('button').some((b) => b.text() === 'Удалить')).toBe(true),
    )
    expect(deletedIds).toHaveLength(0)
    wrapper.unmount()
  })
})
