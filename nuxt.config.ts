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
    // БД для БД-доменов (слой note). Server-side, в браузер не попадает.
    db: {
      driver: 'sqlite', // NUXT_DB_DRIVER=sqlite|postgres
      databaseUrl: 'file:.data/app.db', // NUXT_DATABASE_URL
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
