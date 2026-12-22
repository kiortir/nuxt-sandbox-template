// eslint.config.mjs
import withNuxt from './.nuxt/eslint.config.mjs'
import eslintConfigPrettier from 'eslint-config-prettier'

const restrict = (patterns) => ({ 'no-restricted-imports': ['error', { patterns }] })

const onlyDtos = {
  regex: 'layers/[^/]+/(domain|server|infrastructure|services)/',
  message: 'Клиенту доступны только DTO и схемы из layers/<domain>/shared/.',
}

/** Границы одного layer. Для нового layer — добавить `...layer('<имя>')` в конец списка. */
function layer(name) {
  const noRoot = {
    regex: '^[~@]{1,2}/',
    message:
      '~/ и @/ внутри layer указывают на корневое приложение. Используй #layers/<name>/ или относительный путь.',
  }
  const onlyIndex = {
    regex: `^#layers/(?!${name}(?:/|$))(?!\\w+(?:/index(?:\\.ts)?|/)?$)`,
    message: 'Из чужого layer — только его публичный index.ts.',
  }
  const client = [`layers/${name}/app/**/*.{ts,vue}`, `layers/${name}/shared/**/*.{ts,vue}`]
  const http = [`layers/${name}/server/api/**`]
  return [
    // Клиентский код слоя — только DTO и схемы
    {
      files: client,
      rules: restrict([
        noRoot,
        onlyIndex,
        { regex: '(domain|server|infrastructure|services)/', message: onlyDtos.message },
      ]),
    },
    // HTTP-адаптеры — только service
    {
      files: http,
      rules: restrict([
        noRoot,
        onlyIndex,
        { regex: 'infrastructure/', message: 'server/api вызывает только service.' },
      ]),
    },
    // Всё остальное внутри слоя
    {
      files: [`layers/${name}/**/*.{ts,vue}`],
      ignores: [...client, ...http],
      rules: restrict([noRoot, onlyIndex]),
    },
  ]
}

export default withNuxt(
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      eqeqeq: ['error', 'always'],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  // Клиент работает только с DTO и схемами
  { files: ['app/**/*.{ts,vue}', 'shared/**/*.{ts,vue}'], rules: restrict([onlyDtos]) },
  // UI не ходит в данные: только composable/actions.
  // Надмножество предыдущего блока: поздний блок заменяет ранний целиком, поэтому клиентское правило повторено.
  {
    files: ['app/pages/**', 'app/components/**', 'app/features/*/ui/**'],
    rules: restrict([
      onlyDtos,
      {
        regex: '/api/|\\.repository',
        message: 'Компонент получает состояние только через composable/actions.',
      },
      { regex: '#shared/api/http', message: '$fetch живёт только в repository.' },
    ]),
  },
  ...layer('user'),
  ...layer('note'),
  // Prettier отвечает за форматирование — отключаем конфликтующие стилистические правила ESLint.
  eslintConfigPrettier,
)
