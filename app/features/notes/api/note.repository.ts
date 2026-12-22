// app/features/notes/api/note.repository.ts — HTTP-адаптер заметок; других $fetch в feature нет
import type { CreateNoteRequestDto, NoteResponseDto } from '#layers/note/shared/note.dto'
import { api } from '#shared/api/http'

export function useNoteRepository() {
  return {
    getAll: () => api<NoteResponseDto[]>('/api/notes'),
    create: (input: CreateNoteRequestDto) =>
      api<NoteResponseDto>('/api/notes', { method: 'POST', body: input }),
    remove: (id: string) => api<NoteResponseDto>(`/api/notes/${id}`, { method: 'DELETE' }),
  }
}
