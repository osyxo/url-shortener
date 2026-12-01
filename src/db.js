require('dotenv').config({ quiet: true });
const pgp = require('pg-promise')();

// Параметри підключення беремо зі змінних оточення (.env), а не з коду
const db = pgp({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

module.exports = db;
