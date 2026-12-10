/**
 * Создание таблиц + seed admin
 * Запуск: npm run db:init
 * или автоматически при старте сервера
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('./pool');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(150) NOT NULL UNIQUE,
  password   VARCHAR(255) NOT NULL,
  role       VARCHAR(20)  NOT NULL DEFAULT 'customer'
             CHECK (role IN ('customer', 'admin')),
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resources (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title       VARCHAR(200) NOT NULL,
  description TEXT DEFAULT '',
  price       NUMERIC(12, 2) DEFAULT 0,
  created_by  UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_resources_created_by ON resources(created_by);
`;

async function init() {
  const client = await pool.connect();
  try {
    // Нужно расширение для gen_random_uuid()
    await client.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`);
    await client.query(SCHEMA);
    console.log('✅ Таблицы users и resources готовы');

    // Seed admin
    const { rows } = await client.query(
      `SELECT id FROM users WHERE email = $1`,
      ['admin@example.com']
    );

    if (rows.length === 0) {
      const hash = await bcrypt.hash('admin123', 10);
      await client.query(
        `INSERT INTO users (name, email, password, role)
         VALUES ($1, $2, $3, $4)`,
        ['Admin User', 'admin@example.com', hash, 'admin']
      );
      console.log('✅ Admin создан: admin@example.com / admin123');
    } else {
      console.log('ℹ️  Admin уже существует');
    }
  } finally {
    client.release();
    await pool.end();
  }
}

init().catch((err) => {
  console.error('❌ Ошибка инициализации БД:', err.message);
  process.exit(1);
});
