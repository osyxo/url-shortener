require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yaml');

const db = require('./db');
const linksRouter = require('./routes/links');
const { ApiError } = require('./errors');
const { isValidCode } = require('./validation');

const app = express();
const port = Number(process.env.PORT) || 8080;

// Специфікація — єдине джерело правди: читаємо файл під час запуску
const spec = YAML.parse(fs.readFileSync(path.join(__dirname, '..', 'openapi.yaml'), 'utf8'));

app.use(express.json());

// Службові маршрути (мають іти ДО /:code)
app.get('/health', async (req, res) => {
  try {
    await db.one('SELECT 1');
    res.json({ status: 'ok', database: 'up' });
  } catch {
    res.status(503).json({ status: 'error', database: 'down' });
  }
});
app.use('/docs', swaggerUi.serve, swaggerUi.setup(spec));

// API
app.use('/api/links', linksRouter);

// Перехід за коротким посиланням — останній «звичайний» маршрут
app.get('/:code', async (req, res) => {
  const { code } = req.params;
  if (!isValidCode(code)) {
    throw new ApiError(404, 'LINK_NOT_FOUND', 'Посилання з таким кодом не існує');
  }
  // Один атомарний запит: збільшити лічильник і отримати адресу
  const row = await db.oneOrNone(
    'UPDATE links SET clicks = clicks + 1 WHERE code = $1 RETURNING original_url',
    [code]
  );
  if (!row) {
    throw new ApiError(404, 'LINK_NOT_FOUND', 'Посилання з таким кодом не існує');
  }
  res.redirect(302, row.original_url);
});

// 404 для невідомих маршрутів
app.use((req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Маршрут не знайдено' } });
});

// Обробник помилок (4 аргументи) — завжди останній
app.use((err, req, res, next) => {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message } });
  }
  // Некоректний JSON у тілі запиту
  if (err.type === 'entity.parse.failed') {
    return res
      .status(400)
      .json({ error: { code: 'INVALID_JSON', message: 'Тіло запиту не є коректним JSON' } });
  }
  console.error(err);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Внутрішня помилка сервера' } });
});

app.listen(port, () => console.log(`Server: http://localhost:${port}  Docs: http://localhost:${port}/docs`));
