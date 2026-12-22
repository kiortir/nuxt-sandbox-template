// layers/user/server/api/users/index.post.ts
import { createUserSchema, type CreateUserRequestDto } from '#layers/user/shared/user.dto'
import { createUserService, toUserResponseDto } from '#layers/user/services/user.service'

export default defineEventHandler(async (event) => {
  const body = await readBody<CreateUserRequestDto>(event)
  assertValid(createUserSchema, body) // невалидно → 400 { code: 'VALIDATION', fields }
  const user = await createUserService().createUser(body)
  return toUserResponseDto(user)
})
