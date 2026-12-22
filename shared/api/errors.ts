// shared/api/errors.ts
import { FetchError } from 'ofetch'

/** Машиночитаемая часть ошибки: её кладёт сервер в createError({ data }). */
export interface ErrorData {
  code: string
  message: string
  fields?: Record<string, string>
}

export interface FieldError {
  name: string
  message: string
}

/** Результат мутации: ошибки до UI не долетают, UI смотрит на ok. */
export type ActionResult<T>
  = | { ok: true, data: T }
    | { ok: false, errors?: FieldError[] }

function asErrorData(value: unknown): ErrorData | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined
  }
  const { code, message } = value as ErrorData
  return typeof code === 'string' && typeof message === 'string' ? value as ErrorData : undefined
}

/**
 * Контракт ошибки из любого исключения — undefined, если контракта нет.
 *
 * Один и тот же контракт лежит на разной глубине:
 * - клиент: ofetch кладёт всё тело ответа Nitro в FetchError.data,
 *   а тело устроено как `{ statusCode, statusMessage, message, data: { code, message, fields } }`;
 * - сервер: у ошибки из createError() в .data лежит сам контракт.
 */
export function toErrorData(error: unknown): ErrorData | undefined {
  const data = (error as { data?: unknown } | null | undefined)?.data
  return asErrorData(data) ?? asErrorData((data as { data?: unknown } | null | undefined)?.data)
}

/** Человекочитаемое сообщение из любой ошибки. */
export function toErrorMessage(error: unknown, fallback = 'Что-то пошло не так'): string {
  const contract = toErrorData(error)
  if (contract) {
    return contract.message
  }
  // FetchError без контракта — сеть или чужой сервер; его message технический, пользователю не показываем.
  if (error instanceof FetchError) {
    return fallback
  }
  return error instanceof Error && error.message ? error.message : fallback
}

/** Ошибки по полям из ответа 400 — в виде, который принимает UForm.setErrors(). */
export function toFieldErrors(error: unknown): FieldError[] | undefined {
  const fields = toErrorData(error)?.fields
  return fields && Object.entries(fields).map(([name, message]) => ({ name, message }))
}

/** HTTP-статус ответа, если ошибка пришла с сервера. */
export function getErrorStatus(error: unknown): number | undefined {
  if (error instanceof FetchError) {
    return error.response?.status
  }
  const status = (error as { statusCode?: unknown } | null | undefined)?.statusCode
  return typeof status === 'number' ? status : undefined
}
