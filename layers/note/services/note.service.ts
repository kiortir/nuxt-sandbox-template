// layers/note/services/note.service.ts — бизнес-правила заметок; знает порт, не знает ни HTTP, ни БД.
// Сборка сервиса на реальном соединении — в server/utils/note.runtime.ts (server-контекст слоя).
import type { Note } from '#layers/note/domain/note.model'
import type { NoteRepository } from '#layers/note/domain/note.port'
import type { CreateNoteRequestDto, NoteResponseDto } from '#layers/note/shared/note.dto'

/** Сущность → Response DTO. Вызывается в контроллере, не внутри сервиса. */
export function toNoteResponseDto(note: Note): NoteResponseDto {
  return {
    id: note.id,
    title: note.title,
    content: note.content,
    createdAt: note.createdAt.toISOString(),
  }
}

export function createNoteService(repo: NoteRepository) {
  async function listNotes(): Promise<Note[]> {
    return repo.getAll()
  }

  async function createNote(input: CreateNoteRequestDto): Promise<Note> {
    return repo.create({ ...input, content: input.content ?? '', createdAt: new Date() })
  }

  async function deleteNote(id: string): Promise<Note> {
    const deleted = await repo.delete(id)
    if (!deleted) {
      throw createError({
        statusCode: 404,
        data: { code: 'NOT_FOUND', message: `Заметка ${id} не найдена` },
      })
    }
    return deleted
  }

  return { listNotes, createNote, deleteNote }
}
