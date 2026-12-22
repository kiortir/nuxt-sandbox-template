<!-- app/pages/index.vue — лендинг: карточки-ссылки на оба эталонных среза -->
<script setup lang="ts">
const examples = [
  {
    title: 'Пользователи',
    description:
      'Мок-эталон: фикстуры + мок-адаптер, переключение NUXT_PUBLIC_MOCKS. Домен — layers/user.',
    icon: 'i-lucide-users',
    to: '/users',
  },
  {
    title: 'Заметки',
    description:
      'БД-эталон: Drizzle + sqlite, авто-миграции при старте, PK uuidv7. Домен — layers/note.',
    icon: 'i-lucide-sticky-note',
    to: '/notes',
  },
]
</script>

<template>
  <div class="flex flex-col gap-4">
    <h1 class="text-2xl font-bold text-highlighted">Примеры</h1>
    <UPageGrid>
      <UPageCard
        v-for="example in examples"
        :key="example.to"
        :title="example.title"
        :description="example.description"
        :icon="example.icon"
        :to="example.to"
      />
    </UPageGrid>
  </div>
</template>
