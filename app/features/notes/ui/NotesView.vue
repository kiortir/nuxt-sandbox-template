<!-- app/features/notes/ui/NotesView.vue — только composable и рендер -->
<script setup lang="ts">
import { h, resolveComponent } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import type { CreateNoteRequestDto, NoteResponseDto } from '#layers/note/shared/note.dto'
import { createNoteSchema } from '#layers/note/shared/note.dto'
import { useNoteActions } from '../model/useNoteActions'
import { useNotes } from '../model/useNotes'

const UButton = resolveComponent('UButton')

const form = useTemplateRef('form')
const { notes, pending, errorMessage, fetchNotes } = useNotes()
const { createNote, removeNote } = useNoteActions()

// Модалка создания: кнопка «Создать» — триггер, успешный сабмит закрывает.
const open = ref(false)

const state = reactive<CreateNoteRequestDto>({ title: '', content: '' })

// Двухшаговое удаление: первый клик открывает подтверждение, клик мимо — отменяет.
const confirmId = ref<string | null>(null)

// computed — чтобы смена confirmId перерисовала ячейку с «Подтвердить».
const columns = computed<TableColumn<NoteResponseDto>[]>(() => [
  { accessorKey: 'title', header: 'Заголовок' },
  { accessorKey: 'content', header: 'Текст' },
  {
    accessorKey: 'createdAt',
    header: 'Создана',
    cell: ({ row }) =>
      new Date(row.original.createdAt).toLocaleString('ru-RU', {
        dateStyle: 'short',
        timeStyle: 'short',
      }),
  },
  {
    id: 'actions',
    header: '',
    cell: ({ row }) =>
      h(
        UButton,
        {
          color: 'error',
          variant: 'ghost',
          'data-note-delete': true,
          onClick: () => onDelete(row.original.id),
        },
        () => (confirmId.value === row.original.id ? 'Подтвердить' : 'Удалить'),
      ),
  },
])

function onDocumentClick(event: Event) {
  const target = event.target as Element | null
  // Клик по самой кнопке удаления не отменяет подтверждение: атрибут статический и
  // виден document-listener'у сразу — раньше, чем Vue успеет пропатчить DOM.
  if (target?.closest('[data-note-delete]')) {
    return
  }
  confirmId.value = null
}

onMounted(() => document.addEventListener('click', onDocumentClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocumentClick))

function resetForm() {
  state.title = ''
  state.content = ''
}

// Открываем модалку всегда с чистой формой — и после отмены с заполненными полями тоже.
watch(open, (value) => {
  if (value) resetForm()
})

async function onSubmit() {
  const result = await createNote(state)
  if (!result.ok) {
    form.value?.setErrors(result.errors ?? [])
    return
  }
  open.value = false
  await fetchNotes()
}

async function onDelete(id: string) {
  // Первый клик только показывает «Подтвердить»; второй — удаляет.
  if (confirmId.value !== id) {
    confirmId.value = id
    return
  }
  confirmId.value = null
  const result = await removeNote(id)
  if (result.ok) {
    await fetchNotes()
  }
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex justify-end">
      <UModal v-model:open="open" title="Создать заметку">
        <UButton icon="i-lucide-plus">Создать</UButton>

        <template #body>
          <UForm
            ref="form"
            :schema="createNoteSchema"
            :state="state"
            class="space-y-4"
            @submit="onSubmit"
          >
            <UFormField label="Заголовок" name="title">
              <UInput v-model="state.title" />
            </UFormField>
            <UFormField label="Текст" name="content">
              <UTextarea v-model="state.content" />
            </UFormField>
            <div class="flex justify-end">
              <UButton type="submit">Создать</UButton>
            </div>
          </UForm>
        </template>
      </UModal>
    </div>

    <UAlert v-if="errorMessage" color="error" :title="errorMessage" />
    <UTable
      v-else
      :data="notes"
      :columns="columns"
      :loading="pending"
      empty="Заметок пока нет — создайте первую"
    />
  </div>
</template>
