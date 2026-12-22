// app/features/users/model/useUserActions.ts
import type { ActionResult } from '#shared/api/errors'
import type { CreateUserRequestDto, UserResponseDto } from '#layers/user/shared/user.dto'
import { toErrorMessage, toFieldErrors } from '#shared/api/errors'
import { useUserRepository } from '../api/user.repository'

export function useUserActions() {
  const repo = useUserRepository()
  const toast = useToast()

  async function createUser(input: CreateUserRequestDto): Promise<ActionResult<UserResponseDto>> {
    try {
      const user = await repo.create(input)
      toast.add({ title: 'Пользователь создан', color: 'success' })
      return { ok: true, data: user }
    }
    catch (e) {
      toast.add({
        title: 'Не удалось создать пользователя',
        description: toErrorMessage(e),
        color: 'error',
      })
      return { ok: false, errors: toFieldErrors(e) }
    }
  }

  return { createUser }
}
