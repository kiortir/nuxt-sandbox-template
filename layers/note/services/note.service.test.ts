import { describe, expect, it } from 'vitest'
import type { Note } from '#layers/note/domain/note.model'
import type { NoteRepository } from '#layers/note/domain/note.port'
import { createNoteService } from './note.service'

function createFakeRepo(notes: Note[], createdInputs: Omit<Note, 'id'>[] = []): NoteRepository {
  return {
    async getAll() {
      return [...notes]
    },
    async findById(id) {
      return notes.find((n) => n.id === id) ?? null
    },
    async create(input) {
      createdInputs.push(input)
      const note: Note = { ...input, id: `note-${notes.length + 1}` }
      notes.push(note)
      return note
    },
    async delete(id) {
      const index = notes.findIndex((n) => n.id === id)
      if (index < 0) {
        return null
      }
      return notes.splice(index, 1)[0] ?? null
    },
  }
}

describe('createNoteService', () => {
  it('listNotes возвращает сущности (createdAt — Date)', async () => {
    const notes: Note[] = [{ id: 'n1', title: 'Первая', content: 'Текст', createdAt: new Date(0) }]
    const service = createNoteService(createFakeRepo(notes))

    const result = await service.listNotes()

    expect(result).toHaveLength(1)
    expect(result[0]).toBe(notes[0])
    expect(result[0]?.createdAt).toBeInstanceOf(Date)
  })

  it('createNote без content передаёт в порт content: ""', async () => {
    const createdInputs: Omit<Note, 'id'>[] = []
    const service = createNoteService(createFakeRepo([], createdInputs))

    const created = await service.createNote({ title: 'T' })

    expect(created.title).toBe('T')
    expect(createdInputs[0]).toEqual({ title: 'T', content: '', createdAt: expect.any(Date) })
  })

  it('deleteNote существующей возвращает сущность', async () => {
    const notes: Note[] = [{ id: 'n1', title: 'Первая', content: '', createdAt: new Date(0) }]
    const service = createNoteService(createFakeRepo(notes))

    await expect(service.deleteNote('n1')).resolves.toMatchObject({ id: 'n1' })
  })

  it('deleteNote несуществующей бросает 404 NOT_FOUND', async () => {
    const service = createNoteService(createFakeRepo([]))

    await expect(service.deleteNote('nope')).rejects.toMatchObject({
      statusCode: 404,
      data: { code: 'NOT_FOUND' },
    })
  })
})
