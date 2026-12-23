// vitest.config.ts
import { defineVitestConfig } from '@nuxt/test-utils/config'

export default defineVitestConfig({
  test: {
    environment: 'nuxt',
    include: ['{app,layers,shared,server}/**/*.test.ts'],
    // Первый прогон собирает nuxt-env в beforeAll: на холодном кэше и Windows
    // это дольше дефолтных 10 с (на них падали все файлы разом).
    hookTimeout: 60_000,
  },
})
