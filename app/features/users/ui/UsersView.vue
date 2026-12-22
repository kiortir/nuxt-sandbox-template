<!-- app/features/users/ui/UsersView.vue — только composable и рендер -->
<script setup lang="ts">
import type { CreateUserRequestDto } from '#layers/user/shared/user.dto'
import { createUserSchema } from '#layers/user/shared/user.dto'
import { useUserActions } from '../model/useUserActions'
import { useUsers } from '../model/useUsers'

const form = useTemplateRef('form')
const { users, pending, errorMessage, fetchUsers } = useUsers()
const { createUser } = useUserActions()

const state = reactive<CreateUserRequestDto>({ email: '', name: '' })

async function onSubmit() {
  const result = await createUser(state)
  if (!result.ok) {
    form.value?.setErrors(result.errors ?? [])
    return
  }
  state.email = ''
  state.name = ''
  await fetchUsers()
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <UForm
      ref="form"
      :schema="createUserSchema"
      :state="state"
      @submit="onSubmit"
    >
      <UFormField
        label="Имя"
        name="name"
      >
        <UInput v-model="state.name" />
      </UFormField>
      <UFormField
        label="Email"
        name="email"
      >
        <UInput v-model="state.email" />
      </UFormField>
      <UButton type="submit">
        Создать
      </UButton>
    </UForm>

    <UAlert
      v-if="errorMessage"
      color="error"
      :title="errorMessage"
    />
    <USkeleton
      v-else-if="pending"
      class="h-24 w-full"
    />
    <ul v-else>
      <li
        v-for="user in users"
        :key="user.id"
      >
        {{ user.name }} — {{ user.email }}
      </li>
    </ul>
  </div>
</template>
