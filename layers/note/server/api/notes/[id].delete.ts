// layers/note/server/api/notes/[id].delete.ts
// createRuntimeNoteService — nitro-автоимпорт из server/utils слоя.
import { toNoteResponseDto } from '#layers/note/services/note.service'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({
      statusCode: 400,
      data: { code: 'BAD_REQUEST', message: 'Не передан id заметки' },
    })
  }
  const service = await createRuntimeNoteService()
  const note = await service.deleteNote(id)
  return toNoteResponseDto(note)
})
