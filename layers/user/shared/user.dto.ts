// layers/user/shared/user.dto.ts
import * as yup from 'yup'

/** Request: тип выводится из схемы — схема единственный источник истины. */
export const createUserSchema = yup.object({
  email: yup.string().required('Обязательное поле').email('Некорректный email'),
  name: yup.string().required('Обязательное поле').min(2, 'Минимум 2 символа'),
})
export type CreateUserRequestDto = yup.InferType<typeof createUserSchema>

/** Response: интерфейс — его формирует сервер, клиент не валидирует. */
export interface UserResponseDto {
  id: string
  email: string
  name: string
  createdAt: string // ISO-строка, а не Date
}
