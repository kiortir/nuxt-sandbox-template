<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

// Навигация по доменам: новый домен добавляет сюда свой пункт.
const links: NavigationMenuItem[] = [
  { label: 'Пользователи', to: '/users' },
  { label: 'Заметки', to: '/notes' },
]
</script>

<template>
  <div class="min-h-screen">
    <UHeader title="nuxt-sandbox" to="/">
      <template #right>
        <UNavigationMenu :items="links" />
      </template>
    </UHeader>

    <UContainer class="py-6">
      <slot />
    </UContainer>
  </div>
</template>
