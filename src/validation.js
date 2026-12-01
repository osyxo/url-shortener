const { ApiError } = require('./errors');

const CODE_REGEX = /^[A-Za-z0-9_-]{3,32}$/;
// Шляхи, які вже зайняті сервером: короткий код не може збігатися з ними
const RESERVED = ['api', 'docs', 'health'];
const MAX_URL_LENGTH = 2048;

function isValidCode(code) {
  return typeof code === 'string' && CODE_REGEX.test(code);
}

function isReserved(code) {
  return RESERVED.includes(code.toLowerCase());
}

// Повертає нормалізовану адресу або кидає 400
function validateUrl(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new ApiError(400, 'INVALID_URL', 'Поле originalUrl обовʼязкове і має бути рядком');
  }
  const raw = value.trim();
  if (raw.length > MAX_URL_LENGTH) {
    throw new ApiError(400, 'INVALID_URL', `Адреса задовга (максимум ${MAX_URL_LENGTH} символів)`);
  }
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new ApiError(400, 'INVALID_URL', 'originalUrl має бути коректною абсолютною адресою');
  }
  // Лише http/https: javascript:, data:, file: тощо небезпечні
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new ApiError(400, 'INVALID_URL', 'Дозволені лише адреси зі схемою http або https');
  }
  return url.href;
}

// Тіло запиту має бути JSON-обʼєктом
function requireJsonObject(body) {
  if (body === undefined || body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(
      400,
      'INVALID_BODY',
      'Очікується JSON-обʼєкт у тілі запиту з заголовком Content-Type: application/json'
    );
  }
  return body;
}

function rejectUnknownFields(body, allowed) {
  const extra = Object.keys(body).filter((k) => !allowed.includes(k));
  if (extra.length > 0) {
    throw new ApiError(400, 'UNKNOWN_FIELD', `Невідомі поля: ${extra.join(', ')}`);
  }
}

module.exports = {
  isValidCode,
  isReserved,
  validateUrl,
  requireJsonObject,
  rejectUnknownFields,
  CODE_REGEX,
};
