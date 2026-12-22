// layers/note/services/note.service.ts — бизнес-правила заметок; знает порт, не знает ни HTTP, ни drizzle
import type { Note } from '#layers/note/domain/note.model'
import type { NoteRepository } from '#layers/note/domain/note.port'
import type { CreateNoteRequestDto, NoteResponseDto } from '#layers/note/shared/note.dto'
import { createDrizzleNoteRepository } from '#layers/note/infrastructure/note.drizzle.repository'
import { getNoteDb } from '#layers/note/infrastructure/db'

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

/** Сервис на реальном соединении: адаптер выбирается по конфигу БД. */
export async function createRuntimeNoteService(): Promise<ReturnType<typeof createNoteService>> {
  const db = await getNoteDb()
  return createNoteService(createDrizzleNoteRepository(db))
}
