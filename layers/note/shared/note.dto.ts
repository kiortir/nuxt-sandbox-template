import * as yup from 'yup'

/** Request: тип выводится из схемы — схема единственный источник истины. */
export const createNoteSchema = yup.object({
  // trim() — трансформация до валидации: строка из одних пробелов ловится required,
  // а assertValid возвращает уже обрезанное значение (в сервис идёт оно).
  title: yup.string().trim().required('Обязательное поле').max(200, 'Максимум 200 символов'),
  content: yup.string().trim().max(2000, 'Максимум 2000 символов'),
})
export type CreateNoteRequestDto = yup.InferType<typeof createNoteSchema>

/** Response: интерфейс — его формирует сервер, клиент не валидирует. */
export interface NoteResponseDto {
  id: string
  title: string
  content: string
  createdAt: string // ISO-строка, а не Date
}
