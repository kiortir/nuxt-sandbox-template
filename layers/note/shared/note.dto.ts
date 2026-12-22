import * as yup from 'yup'

/** Request: тип выводится из схемы — схема единственный источник истины. */
export const createNoteSchema = yup.object({
  title: yup.string().required('Обязательное поле').max(200, 'Максимум 200 символов'),
  content: yup.string().max(2000, 'Максимум 2000 символов'),
})
export type CreateNoteRequestDto = yup.InferType<typeof createNoteSchema>

/** Response: интерфейс — его формирует сервер, клиент не валидирует. */
export interface NoteResponseDto {
  id: string
  title: string
  content: string
  createdAt: string // ISO-строка, а не Date
}
