<script setup lang="ts">
import type { NuxtError } from '#app'

defineProps<{ error: NuxtError }>()
</script>

<template>
  <UApp>
    <div class="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
      <p class="text-8xl font-bold text-muted">{{ error.statusCode }}</p>
      <p class="text-lg text-toned">{{ error.message }}</p>
      <UButton @click="clearError({ redirect: '/' })">На главную</UButton>
    </div>
  </UApp>
</template>
