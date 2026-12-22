import { describe, expect, it } from 'vitest'
import { ValidationError } from 'yup'
import { createUserSchema } from './user.dto'

describe('createUserSchema', () => {
  it('принимает корректные данные', async () => {
    const input = { email: 'anna@example.com', name: 'Анна' }

    await expect(createUserSchema.validate(input)).resolves.toEqual(input)
  })

  it('отвергает пустые поля и невалидный email, собирая все ошибки', async () => {
    const result = await createUserSchema
      .validate({ email: 'not-an-email', name: 'A' }, { abortEarly: false })
      .catch((e: unknown) => e)

    expect(ValidationError.isError(result)).toBe(true)
    const paths = ValidationError.isError(result) ? result.inner.map((i) => i.path).sort() : []
    expect(paths).toEqual(['email', 'name'])
  })
})
