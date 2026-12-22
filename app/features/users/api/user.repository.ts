// app/features/users/api/user.repository.ts
import type { CreateUserRequestDto, UserResponseDto } from '#layers/user/shared/user.dto'
import { api } from '#shared/api/http'

export function useUserRepository() {
  return {
    getAll: () => api<UserResponseDto[]>('/api/users'),
    create: (input: CreateUserRequestDto) =>
      api<UserResponseDto>('/api/users', { method: 'POST', body: input }),
  }
}
