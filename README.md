# URL Shortener (лабораторна робота №6)

Сервіс скорочення посилань: Express.js 5 + PostgreSQL + Docker. API описане у `openapi.yaml`.

## Запуск з нуля

1. Встановіть і запустіть Docker Desktop.
2. Створіть файл `.env` з шаблону й задайте свої значення (пароль — власний):
   ```
   cp .env.sample .env
   ```
   Приклад значень: `DB_HOST=db`, `DB_PORT=5432`, `DB_USER=postgres`, `DB_PASSWORD=<ваш пароль>`,
   `DB_NAME=shortener`, `PORT=8080`, `BASE_URL=http://localhost:8080`.
3. Запустіть:
   ```
   docker compose up --build
   ```
4. Відкрийте:
   - Swagger UI: http://localhost:8080/docs
   - Health check: http://localhost:8080/health

## Повне скидання бази (видаляє дані!)

```
docker compose down --volumes
```

## Перевірка специфікації

```
npx @redocly/cli lint openapi.yaml
```
