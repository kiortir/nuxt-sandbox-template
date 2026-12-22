<!-- app/features/users/ui/UsersView.vue — только composable и рендер -->
<script setup lang="ts">
import { resolveComponent } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import type { CreateUserRequestDto, UserResponseDto } from '#layers/user/shared/user.dto'
import { createUserSchema } from '#layers/user/shared/user.dto'
import { useUserActions } from '../model/useUserActions'
import { useUsers } from '../model/useUsers'

const UButton = resolveComponent('UButton')

const form = useTemplateRef('form')
const { users, pending, errorMessage, fetchUsers } = useUsers()
const { createUser } = useUserActions()

// Модалка создания: кнопка «Создать» — триггер, успешный сабмит закрывает.
const open = ref(false)

const state = reactive<CreateUserRequestDto>({ email: '', name: '' })

const columns: TableColumn<UserResponseDto>[] = [
  { accessorKey: 'name', header: 'Имя' },
  { accessorKey: 'email', header: 'Email' },
  {
    accessorKey: 'createdAt',
    header: 'Создан',
    cell: ({ row }) =>
      new Date(row.original.createdAt).toLocaleString('ru-RU', {
        dateStyle: 'short',
        timeStyle: 'short',
      }),
  },
]

function resetForm() {
  state.email = ''
  state.name = ''
}

// Открываем модалку всегда с чистой формой — и после отмены с заполненными полями тоже.
watch(open, (value) => {
  if (value) resetForm()
})

async function onSubmit() {
  const result = await createUser(state)
  if (!result.ok) {
    form.value?.setErrors(result.errors ?? [])
    return
  }
  open.value = false
  await fetchUsers()
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex justify-end">
      <UModal v-model:open="open" title="Создать пользователя">
        <UButton icon="i-lucide-plus">Создать</UButton>

        <template #body>
          <UForm
            ref="form"
            :schema="createUserSchema"
            :state="state"
            class="space-y-4"
            @submit="onSubmit"
          >
            <UFormField label="Имя" name="name">
              <UInput v-model="state.name" />
            </UFormField>
            <UFormField label="Email" name="email">
              <UInput v-model="state.email" />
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
      :data="users"
      :columns="columns"
      :loading="pending"
      empty="Пользователей пока нет — создайте первого"
    />
  </div>
</template>
