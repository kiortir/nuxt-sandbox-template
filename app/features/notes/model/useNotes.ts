import type { NoteResponseDto } from '#layers/note/shared/note.dto'
import { toErrorMessage } from '#shared/api/errors'
import { useNoteRepository } from '../api/note.repository'

export function useNotes() {
  const repo = useNoteRepository()
  const notes = ref<NoteResponseDto[]>([])
  const pending = ref(false)
  const error = ref<Error | null>(null)
  // '' когда ошибки нет — алерт в шаблоне показывается по errorMessage.
  const errorMessage = computed(() => (error.value ? toErrorMessage(error.value) : ''))

  async function fetchNotes() {
    pending.value = true
    error.value = null
    try {
      notes.value = await repo.getAll()
    } catch (e) {
      error.value = e as Error
    } finally {
      pending.value = false
    }
  }

  // Канон загрузки: вызов в setup без await — страница не ждёт, показывает pending/skeleton.
  fetchNotes()

  return { notes, pending, error, errorMessage, fetchNotes }
}
