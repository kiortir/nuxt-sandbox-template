<!-- app/features/notes/ui/NotesView.vue — только composable и рендер -->
<script setup lang="ts">
import type { CreateNoteRequestDto } from '#layers/note/shared/note.dto'
import { createNoteSchema } from '#layers/note/shared/note.dto'
import { useNoteActions } from '../model/useNoteActions'
import { useNotes } from '../model/useNotes'

const form = useTemplateRef('form')
const { notes, pending, errorMessage, fetchNotes } = useNotes()
const { createNote, removeNote } = useNoteActions()

const state = reactive<CreateNoteRequestDto>({ title: '', content: '' })

// Двухшаговое удаление: первый клик открывает подтверждение, клик мимо — отменяет.
const confirmId = ref<string | null>(null)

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

async function onSubmit() {
  const result = await createNote(state)
  if (!result.ok) {
    form.value?.setErrors(result.errors ?? [])
    return
  }
  state.title = ''
  state.content = ''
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
    <UForm ref="form" :schema="createNoteSchema" :state="state" @submit="onSubmit">
      <UFormField label="Заголовок" name="title">
        <UInput v-model="state.title" />
      </UFormField>
      <UFormField label="Текст" name="content">
        <UTextarea v-model="state.content" />
      </UFormField>
      <UButton type="submit"> Создать </UButton>
    </UForm>

    <UAlert v-if="errorMessage" color="error" :title="errorMessage" />
    <USkeleton v-else-if="pending" class="h-24 w-full" />
    <div v-else>
      <ul v-if="notes.length > 0">
        <li v-for="note in notes" :key="note.id" class="flex items-center justify-between gap-2">
          <span
            >{{ note.title }}<template v-if="note.content"> — {{ note.content }}</template></span
          >
          <UButton color="error" variant="ghost" data-note-delete @click="onDelete(note.id)">
            {{ confirmId === note.id ? 'Подтвердить' : 'Удалить' }}
          </UButton>
        </li>
      </ul>
      <p v-else>Заметок пока нет — создайте первую</p>
    </div>
  </div>
</template>
