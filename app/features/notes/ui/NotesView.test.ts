import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import type { DOMWrapper } from '@vue/test-utils'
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

// Модалка телепортируется в body — её форма ищется по документу, не через wrapper.
async function openCreateModal(createButton: DOMWrapper<Element> | undefined) {
  expect(createButton).toBeDefined()
  await createButton?.trigger('click')
  await vi.waitFor(() => expect(document.body.querySelector('form')).toBeTruthy())
}

function setNativeValue(el: Element, value: string) {
  ;(el as HTMLInputElement).value = value
  el.dispatchEvent(new Event('input'))
}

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

  it('после загрузки рендерит заметки в таблице', async () => {
    storedNotes.push({ ...noteDto })
    const wrapper = await mountSuspended(NotesView)

    // Ждём наблюдаемый факт: строка загрузки UTable сама является tr, счётчик не годится.
    await vi.waitFor(() => expect(wrapper.text()).toContain('Первая заметка'))
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
  })

  it('сабмит формы в модалке вызывает POST и показывает новую заметку', async () => {
    const wrapper = await mountSuspended(NotesView)
    await openCreateModal(wrapper.findAll('button').find((b) => b.text() === 'Создать'))

    const titleInput = document.body.querySelector('input')
    expect(titleInput).toBeTruthy()
    setNativeValue(titleInput as Element, 'Первая заметка')
    const contentTextarea = document.body.querySelector('textarea')
    expect(contentTextarea).toBeTruthy()
    setNativeValue(contentTextarea as Element, 'Текст')

    document.body.querySelector('form')?.dispatchEvent(new Event('submit'))
    await vi.waitFor(() => expect(postedNotes).toHaveLength(1))
    await vi.waitFor(() => expect(wrapper.text()).toContain('Первая заметка'))
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
  })

  it('удаление в два клика: второй клик вызывает DELETE, заметка исчезает', async () => {
    storedNotes.push({ ...noteDto })
    const wrapper = await mountSuspended(NotesView)
    await vi.waitFor(() =>
      expect(wrapper.findAll('button').some((b) => b.text() === 'Удалить')).toBe(true),
    )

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
    await vi.waitFor(() =>
      expect(wrapper.findAll('button').some((b) => b.text() === 'Удалить')).toBe(true),
    )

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
    await vi.waitFor(() =>
      expect(wrapper.findAll('button').some((b) => b.text() === 'Удалить')).toBe(true),
    )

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
