// layers/user/server/api/users/index.get.ts
import { createUserService, toUserResponseDto } from '#layers/user/services/user.service'

export default defineEventHandler(async () => {
  const users = await createUserService().listUsers()
  return users.map(toUserResponseDto)
})
