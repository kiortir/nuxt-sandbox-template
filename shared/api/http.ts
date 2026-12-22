// shared/api/http.ts
import { $fetch } from 'ofetch'

/**
 * Методы, требующие авторизацию.
 * Вся auth-логика (токен в onRequest, обработка 401 в onResponseError) будет добавлена только здесь.
 */
export const api = $fetch.create({})

/** Публичные методы. Остаётся без перехватчиков. */
export const apiPublic = $fetch.create({})
