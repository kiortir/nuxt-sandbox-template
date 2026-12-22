export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@pinia/nuxt', '@nuxt/eslint'],

  ssr: false,

  // Nuxt UI: Tailwind + стили компонентов.
  css: ['~/assets/css/main.css'],

  runtimeConfig: {
    public: {
      // Демо-режим: данные отдают мок-адаптеры.
      // Выключается env-переменной NUXT_PUBLIC_MOCKS=false при переходе на реальный бэкенд.
      mocks: true,
    },
  },

  compatibilityDate: '2026-12-22',

  eslint: {
    config: { stylistic: true },
  },

  pinia: {
    // app/stores подхватывается модулем автоматически; здесь — сторы внутри layers
    storesDirs: ['./layers/*/app/stores/**'],
  },
})
