// server/utils/validation.ts — автоимпорт в Nitro
import type { AnySchema, ValidationError } from 'yup'

/**
 * Валидирует входящие данные Yup-схемой. Невалидно — бросает 400 VALIDATION
 * с ошибками по полям. Синхронная: assertions-функции не могут быть async.
 * Возвращает приведённое схемой значение (трансформации вроде trim применены) —
 * в сервис прокидывайте его, а не исходные данные.
 */
export function assertValid<T>(schema: AnySchema<T>, data: unknown): T {
  try {
    return schema.validateSync(data, { abortEarly: false }) as T
  } catch (e) {
    const err = e as ValidationError
    const fields = Object.fromEntries(err.inner.map((i) => [i.path, i.message]))
    throw createError({
      statusCode: 400,
      data: { code: 'VALIDATION', message: 'Некорректные данные', fields },
    })
  }
}
