import { getTableColumns } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
// Страж дрейфа пары: sqlite и postgres схемы обязаны совпадать содержимо —
// одинаковые ключи-свойства и одинаковые SQL-имена колонок (см. §12 конвенций).
import { notes as notesSqlite } from './note.schema'
import { notes as notesPostgres } from './note.schema.postgres'

describe('пара диалектных схем note', () => {
  it('sqlite и postgres схемы имеют одинаковые колонки (свойства и SQL-имена)', () => {
    const sqliteColumns = getTableColumns(notesSqlite)
    const postgresColumns = getTableColumns(notesPostgres)

    expect(Object.keys(sqliteColumns)).toEqual(Object.keys(postgresColumns))
    expect(Object.values(sqliteColumns).map((c) => c.name)).toEqual(
      Object.values(postgresColumns).map((c) => c.name),
    )
  })
})
