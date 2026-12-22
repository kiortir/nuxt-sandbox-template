// layers/user/server/api/users/index.get.ts
import { createUserService } from '#layers/user/server/services/users/user.service'

export default defineEventHandler(() => createUserService().listUsers())
