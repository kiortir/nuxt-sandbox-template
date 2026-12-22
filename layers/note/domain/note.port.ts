// layers/note/domain/note.port.ts — что домену нужно от хранилища; не знает ни о HTTP, ни о DTO, ни о drizzle
import type { Note } from './note.model'

export interface NoteRepository {
  getAll(): Promise<Note[]>
  findById(id: string): Promise<Note | null>
  create(input: Omit<Note, 'id'>): Promise<Note>
  delete(id: string): Promise<Note | null>
}
