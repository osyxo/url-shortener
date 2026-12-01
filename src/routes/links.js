const express = require('express');
const db = require('../db');
const { ApiError } = require('../errors');
const { generateCode } = require('../codegen');
const {
  isReserved,
  validateUrl,
  requireJsonObject,
  rejectUnknownFields,
  CODE_REGEX,
} = require('../validation');

const router = express.Router();
const UNIQUE_VIOLATION = '23505';
const MAX_GENERATION_ATTEMPTS = 5;

// Рядок із БД → обʼєкт Link зі специфікації
function toLink(row) {
  const base = process.env.BASE_URL.replace(/\/$/, '');
  return {
    code: row.code,
    shortUrl: `${base}/${row.code}`,
    originalUrl: row.original_url,
    createdAt: row.created_at,
    clicks: row.clicks,
  };
}

function notFound() {
  return new ApiError(404, 'LINK_NOT_FOUND', 'Посилання з таким кодом не існує');
}

// GET /api/links — усі посилання
router.get('/', async (req, res) => {
  const rows = await db.any('SELECT * FROM links ORDER BY created_at DESC');
  res.json(rows.map(toLink));
});

// POST /api/links — створити
router.post('/', async (req, res) => {
  const body = requireJsonObject(req.body);
  rejectUnknownFields(body, ['originalUrl', 'alias']);
  const originalUrl = validateUrl(body.originalUrl);

  const location = (row) => `/api/links/${row.code}`;

  // 1) Користувач запропонував власний код
  if (body.alias !== undefined) {
    const alias = body.alias;
    if (typeof alias !== 'string' || !CODE_REGEX.test(alias)) {
      throw new ApiError(
        400,
        'INVALID_ALIAS',
        'alias має містити 3-32 символи: латинські літери, цифри, «-» або «_»'
      );
    }
    if (isReserved(alias)) {
      throw new ApiError(409, 'ALIAS_TAKEN', 'Цей alias зарезервований сервером');
    }
    try {
      const row = await db.one(
        `INSERT INTO links (code, original_url, is_custom)
         VALUES ($1, $2, TRUE) RETURNING *`,
        [alias, originalUrl]
      );
      return res.status(201).location(location(row)).json(toLink(row));
    } catch (err) {
      if (err.code === UNIQUE_VIOLATION) {
        throw new ApiError(409, 'ALIAS_TAKEN', 'Цей alias уже зайнятий');
      }
      throw err;
    }
  }

  // 2) Та сама адреса вже скорочена автоматично — повертаємо наявне посилання
  const existing = await db.oneOrNone(
    'SELECT * FROM links WHERE original_url = $1 AND is_custom = FALSE LIMIT 1',
    [originalUrl]
  );
  if (existing) {
    return res.status(200).json(toLink(existing));
  }

  // 3) Генеруємо код; у разі збігу пробуємо ще раз
  for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt++) {
    const code = generateCode();
    if (isReserved(code)) continue;
    try {
      const row = await db.one(
        `INSERT INTO links (code, original_url, is_custom)
         VALUES ($1, $2, FALSE) RETURNING *`,
        [code, originalUrl]
      );
      return res.status(201).location(location(row)).json(toLink(row));
    } catch (err) {
      if (err.code !== UNIQUE_VIOLATION) throw err;
    }
  }
  throw new Error('Не вдалося згенерувати унікальний код');
});

// GET /api/links/:code — одне посилання
router.get('/:code', async (req, res) => {
  const row = await db.oneOrNone('SELECT * FROM links WHERE code = $1', [req.params.code]);
  if (!row) throw notFound();
  res.json(toLink(row));
});

// PATCH /api/links/:code — змінити originalUrl
router.patch('/:code', async (req, res) => {
  const body = requireJsonObject(req.body);
  rejectUnknownFields(body, ['originalUrl']);
  const originalUrl = validateUrl(body.originalUrl);

  const row = await db.oneOrNone(
    'UPDATE links SET original_url = $1 WHERE code = $2 RETURNING *',
    [originalUrl, req.params.code]
  );
  if (!row) throw notFound();
  res.json(toLink(row));
});

// DELETE /api/links/:code
router.delete('/:code', async (req, res) => {
  const result = await db.result('DELETE FROM links WHERE code = $1', [req.params.code]);
  if (result.rowCount === 0) throw notFound();
  res.status(204).end();
});

module.exports = router;
