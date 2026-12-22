import { describe, expect, it } from 'vitest'
import { ValidationError } from 'yup'
import { createNoteSchema } from './note.dto'

describe('createNoteSchema', () => {
  it('принимает корректные данные', async () => {
    const input = { title: 'Первая заметка', content: 'Текст заметки' }

    await expect(createNoteSchema.validate(input)).resolves.toEqual(input)
  })

  it('content опционален', async () => {
    await expect(createNoteSchema.validate({ title: 'Без текста' })).resolves.toEqual({
      title: 'Без текста',
    })
  })

  it('title без поля — «Обязательное поле»', async () => {
    const result = await createNoteSchema.validate({ content: 'x' }).catch((e: unknown) => e)

    expect(ValidationError.isError(result)).toBe(true)
    if (ValidationError.isError(result)) {
      expect(result.errors).toContain('Обязательное поле')
    }
  })

  it('title длиннее 200 символов — «Максимум 200 символов»', async () => {
    const result = await createNoteSchema
      .validate({ title: 'a'.repeat(201) })
      .catch((e: unknown) => e)

    expect(ValidationError.isError(result)).toBe(true)
    if (ValidationError.isError(result)) {
      expect(result.errors).toContain('Максимум 200 символов')
    }
  })

  it('content длиннее 2000 символов — «Максимум 2000 символов»', async () => {
    const result = await createNoteSchema
      .validate({ title: 'ok', content: 'b'.repeat(2001) })
      .catch((e: unknown) => e)

    expect(ValidationError.isError(result)).toBe(true)
    if (ValidationError.isError(result)) {
      expect(result.errors).toContain('Максимум 2000 символов')
    }
  })

  it('title и content обрезаются по краям', async () => {
    await expect(
      createNoteSchema.validate({ title: '  Покупки  ', content: '  Молоко  ' }),
    ).resolves.toEqual({ title: 'Покупки', content: 'Молоко' })
  })

  it('title из одних пробелов — «Обязательное поле»', async () => {
    const result = await createNoteSchema.validate({ title: '   ' }).catch((e: unknown) => e)

    expect(ValidationError.isError(result)).toBe(true)
    if (ValidationError.isError(result)) {
      expect(result.errors).toContain('Обязательное поле')
    }
  })
})
