// server/utils/validation.ts — автоимпорт в Nitro
import type { AnySchema, ValidationError } from 'yup'

/**
 * Валидирует входящие данные Yup-схемой. Невалидно — бросает 400 VALIDATION
 * с ошибками по полям. Синхронная: assertions-функции не могут быть async.
 */
export function assertValid<T>(schema: AnySchema<T>, data: unknown): asserts data is T {
  try {
    schema.validateSync(data, { abortEarly: false })
  }
  catch (e) {
    const err = e as ValidationError
    const fields = Object.fromEntries(err.inner.map(i => [i.path, i.message]))
    throw createError({
      statusCode: 400,
      data: { code: 'VALIDATION', message: 'Некорректные данные', fields },
    })
  }
}
