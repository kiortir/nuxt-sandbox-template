// layers/note/server/api/notes/index.get.ts
// createRuntimeNoteService — nitro-автоимпорт из server/utils слоя.
import { toNoteResponseDto } from '#layers/note/services/note.service'

export default defineEventHandler(async () => {
  const service = await createRuntimeNoteService()
  const notes = await service.listNotes()
  return notes.map(toNoteResponseDto)
})
