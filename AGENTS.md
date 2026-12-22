# AGENTS.md

Правила работы в проекте — в [`agents/conventions.md`](agents/conventions.md).
Прочитай их целиком до первой правки: структура, границы слоёв, контракт ошибок, моки, тесты.

Коротко:

- `yarn check` — единственный гейт (lint + typecheck + tests). Зелёный — значит готово.
- Новый домен = новый layer в `layers/<name>/` по образцу `layers/user` + `...layer('<name>')`
  в `eslint.config.mjs`. Новая feature — по образцу `app/features/users`.
- Сервер бросает `createError({ statusCode, data: { code, message, fields? } })`; клиент читает
  контракт через `toErrorMessage` / `toFieldErrors` из `#shared/api/errors`.
- Моки — только адаптеры в `infrastructure/` слоя; клиент всегда ходит через `/api/...`.
