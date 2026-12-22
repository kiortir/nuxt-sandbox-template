// app/features/users/model/useUsers.ts
import type { UserResponseDto } from '#layers/user/shared/user.dto'
import { toErrorMessage } from '#shared/api/errors'
import { useUserRepository } from '../api/user.repository'

export function useUsers() {
  const repo = useUserRepository()
  const users = ref<UserResponseDto[]>([])
  const pending = ref(false)
  const error = ref<Error | null>(null)
  // '' когда ошибки нет — алерт в шаблоне показывается по errorMessage.
  const errorMessage = computed(() => (error.value ? toErrorMessage(error.value) : ''))

  async function fetchUsers() {
    pending.value = true
    error.value = null
    try {
      users.value = await repo.getAll()
    }
    catch (e) {
      error.value = e as Error
    }
    finally {
      pending.value = false
    }
  }

  // Канон загрузки: вызов в setup без await — страница не ждёт, показывает pending/skeleton.
  fetchUsers()

  return { users, pending, error, errorMessage, fetchUsers }
}
