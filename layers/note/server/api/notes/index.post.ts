// layers/note/server/api/notes/index.post.ts
import { createNoteSchema, type CreateNoteRequestDto } from '#layers/note/shared/note.dto'
// createRuntimeNoteService — nitro-автоимпорт из server/utils слоя.
import { toNoteResponseDto } from '#layers/note/services/note.service'

export default defineEventHandler(async (event) => {
  const body = await readBody<CreateNoteRequestDto>(event)
  // assertValid возвращает приведённое схемой значение (trim) — в сервис идёт оно.
  // Dto указан явно: в build-режиме vue-tsc вывод T у автоимпорта ненадёжен.
  const input = assertValid<CreateNoteRequestDto>(createNoteSchema, body) // невалидно → 400 { code: 'VALIDATION', fields }
  const service = await createRuntimeNoteService()
  const note = await service.createNote(input)
  return toNoteResponseDto(note)
})
