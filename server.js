require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { pool } = require('./db/pool');
const authRoutes = require('./routes/auth');
const resourceRoutes = require('./routes/resources');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} | ${req.method} ${req.originalUrl}`);
  next();
});

// Статика (сайт)
app.use(express.static(path.join(__dirname, 'public')));

// API
app.use('/api', authRoutes);
app.use('/api', resourceRoutes);

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Внутренняя ошибка сервера' });
});

async function start() {
  // Проверяем подключение к БД
  try {
    await pool.query('SELECT 1');
    console.log('PostgreSQL подключён');
  } catch (err) {
    console.error('Не удалось подключиться к PostgreSQL:', err.message);
    console.error('Проверь .env и что PostgreSQL запущен.');
    console.error('Затем выполни: npm run db:init');
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`\nСайт + API:  http://localhost:${PORT}`);
    console.log(`Admin:        admin@example.com / admin123\n`);
  });
}

start();
