// layers/user/shared/user.dto.ts
import * as yup from 'yup'

/** Request: тип выводится из схемы — схема единственный источник истины. */
export const createUserSchema = yup.object({
  email: yup.string().email().required(),
  name: yup.string().min(2).required(),
})
export type CreateUserRequestDto = yup.InferType<typeof createUserSchema>

/** Response: интерфейс — его формирует сервер, клиент не валидирует. */
export interface UserResponseDto {
  id: string
  email: string
  name: string
  createdAt: string // ISO-строка, а не Date
}
