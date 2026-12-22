// layers/note/index.ts — публичный API слоя: то, что разрешено импортировать другим layers.
// Серверные экспорты — только для других layers на сервере; клиент DTO берёт напрямую из shared/.
export { createNoteService } from './services/note.service'
export type { CreateNoteRequestDto, NoteResponseDto } from './shared/note.dto'
