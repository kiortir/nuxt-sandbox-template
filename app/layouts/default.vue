<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'
import { name } from '~~/package.json'

// Навигация по доменам: новый домен добавляет сюда свой пункт.
const links: NavigationMenuItem[] = [
  { label: 'Пользователи', to: '/users' },
  { label: 'Заметки', to: '/notes' },
]
</script>

<template>
  <div class="flex h-dvh flex-col overflow-hidden">
    <!-- Колонка на весь вьюпорт: шапка своей высоты, контент — остаток, скролл внутри. -->
    <UHeader :title="name" to="/">
      <UNavigationMenu :items="links" />
    </UHeader>

    <!-- min-h-0 разрешает флекс-ребёнку сжаться ниже контента — без него скролл не включится. -->
    <main class="min-h-0 flex-1 overflow-y-auto">
      <UContainer class="py-6">
        <slot />
      </UContainer>
    </main>
  </div>
</template>
