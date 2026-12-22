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

/** Человекочитаемое сообщение из любой ошибки. */
export function toErrorMessage(error: unknown, fallback = 'Что-то пошло не так'): string {
  if (error instanceof FetchError) {
    return (error.data as ErrorData | undefined)?.message ?? error.message ?? fallback
  }
  if (error instanceof Error) {
    return error.message
  }
  return fallback
}

/** Ошибки по полям из ответа 400 — в виде, который принимает UForm.setErrors(). */
export function toFieldErrors(error: unknown): FieldError[] | undefined {
  if (!(error instanceof FetchError)) {
    return undefined
  }
  const fields = (error.data as ErrorData | undefined)?.fields
  return fields && Object.entries(fields).map(([name, message]) => ({ name, message }))
}
