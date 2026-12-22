// server/utils/validation.test.ts
import * as yup from 'yup'
import { describe, expect, it } from 'vitest'
import { assertValid } from './validation'

const schema = yup.object({
  email: yup.string().required('Обязательное поле').email('Некорректный email'),
  name: yup.string().required('Обязательное поле'),
})

/** Ловит брошенную ошибку и оставляет то, что уходит в ответ клиенту. */
function validate(data: unknown): { statusCode?: number; data?: unknown } | undefined {
  try {
    assertValid(schema, data)
    return undefined
  } catch (e) {
    const { statusCode, data: payload } = e as { statusCode?: number; data?: unknown }
    return { statusCode, data: payload }
  }
}

describe('assertValid', () => {
  it('пропускает валидные данные', () => {
    expect(validate({ email: 'anna@example.com', name: 'Анна' })).toBeUndefined()
  })

  it('возвращает приведённое схемой значение — трансформации доезжают до сервиса', () => {
    const trimmed = yup.object({ name: yup.string().trim().required('Обязательное поле') })

    expect(assertValid(trimmed, { name: '  Анна  ' })).toEqual({ name: 'Анна' })
  })

  it('невалидные данные → 400 VALIDATION с ошибками по каждому полю', () => {
    expect(validate({ email: 'not-an-email' })).toEqual({
      statusCode: 400,
      data: {
        code: 'VALIDATION',
        message: 'Некорректные данные',
        fields: { email: 'Некорректный email', name: 'Обязательное поле' },
      },
    })
  })
})
