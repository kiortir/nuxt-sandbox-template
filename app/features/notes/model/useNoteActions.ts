import type { ActionResult } from '#shared/api/errors'
import type { CreateNoteRequestDto, NoteResponseDto } from '#layers/note/shared/note.dto'
import { toErrorMessage, toFieldErrors } from '#shared/api/errors'
import { useNoteRepository } from '../api/note.repository'

export function useNoteActions() {
  const repo = useNoteRepository()
  const toast = useToast()

  async function createNote(input: CreateNoteRequestDto): Promise<ActionResult<NoteResponseDto>> {
    try {
      const note = await repo.create(input)
      toast.add({ title: 'Заметка создана', color: 'success' })
      return { ok: true, data: note }
    } catch (e) {
      toast.add({
        title: 'Не удалось создать заметку',
        description: toErrorMessage(e),
        color: 'error',
      })
      return { ok: false, errors: toFieldErrors(e) }
    }
  }

  async function removeNote(id: string): Promise<ActionResult<NoteResponseDto>> {
    try {
      const note = await repo.remove(id)
      toast.add({ title: 'Заметка удалена', color: 'success' })
      return { ok: true, data: note }
    } catch (e) {
      toast.add({
        title: 'Не удалось удалить заметку',
        description: toErrorMessage(e),
        color: 'error',
      })
      return { ok: false, errors: toFieldErrors(e) }
    }
  }

  return { createNote, removeNote }
}
