// layers/user/index.ts — публичный API слоя: то, что разрешено импортировать другим layers.
// Серверные экспорты — только для других layers на сервере; клиент DTO берёт напрямую из shared/.
export { createUserService } from './server/services/users/user.service'
export type { CreateUserRequestDto, UserResponseDto } from './shared/user.dto'
