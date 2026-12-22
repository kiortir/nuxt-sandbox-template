// shared/api/errors.test.ts
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { FetchError } from 'ofetch'
import { describe, expect, it } from 'vitest'
import { getErrorStatus, toErrorData, toErrorMessage, toFieldErrors } from './errors'
import { apiPublic } from './http'

/** Ошибка такой, какую ofetch делает из ответа Nitro: всё тело ответа — в FetchError.data. */
function nitroError(statusCode: number, contract?: object): FetchError {
  const error = new FetchError(`[POST] "/api/users": ${statusCode}`)
  Object.defineProperty(error, 'response', { value: { status: statusCode } })
  Object.defineProperty(error, 'data', {
    value: { error: true, statusCode, statusMessage: 'Server Error', message: '', data: contract },
  })
  return error
}

describe('контракт ошибок', () => {
  it('настоящий ответ сервера: тело Nitro → FetchError → контракт', async () => {
    // Тело — как у собранного Nitro (проверено curl): контракт вложен в data.
    const body = JSON.stringify({
      error: true,
      statusCode: 409,
      statusMessage: 'Server Error',
      message: '',
      data: { code: 'EMAIL_TAKEN', message: 'Email уже занят' },
    })
    registerEndpoint('/api/__contract', {
      method: 'POST',
      handler: () =>
        new Response(body, { status: 409, headers: { 'content-type': 'application/json' } }),
    })

    const error = await apiPublic('/api/__contract', { method: 'POST', body: {} }).then(
      () => null,
      (e) => e,
    )

    expect(error).toBeInstanceOf(FetchError)
    expect(getErrorStatus(error)).toBe(409)
    expect(toErrorData(error)).toEqual({ code: 'EMAIL_TAKEN', message: 'Email уже занят' })
    expect(toErrorMessage(error)).toBe('Email уже занят')
  })

  it('400 VALIDATION: сообщение и ошибки по полям', () => {
    const error = nitroError(400, {
      code: 'VALIDATION',
      message: 'Некорректные данные',
      fields: { email: 'Некорректный email', name: 'Обязательное поле' },
    })

    expect(getErrorStatus(error)).toBe(400)
    expect(toErrorMessage(error)).toBe('Некорректные данные')
    expect(toFieldErrors(error)).toEqual([
      { name: 'email', message: 'Некорректный email' },
      { name: 'name', message: 'Обязательное поле' },
    ])
  })

  it('ошибка из createError на сервере: контракт лежит в .data напрямую', () => {
    const error = { statusCode: 409, data: { code: 'EMAIL_TAKEN', message: 'Email уже занят' } }

    expect(getErrorStatus(error)).toBe(409)
    expect(toErrorData(error)).toEqual({ code: 'EMAIL_TAKEN', message: 'Email уже занят' })
  })

  it('без контракта: FetchError → запасное сообщение, Error → его текст', () => {
    expect(toErrorData(nitroError(500))).toBeUndefined()
    expect(toErrorMessage(nitroError(500))).toBe('Что-то пошло не так')
    expect(toFieldErrors(nitroError(500))).toBeUndefined()

    expect(toErrorMessage(new Error('Сервер недоступен'))).toBe('Сервер недоступен')
    expect(toErrorMessage('странный объект', 'Запасное')).toBe('Запасное')
    expect(toErrorMessage(null)).toBe('Что-то пошло не так')
  })
})
