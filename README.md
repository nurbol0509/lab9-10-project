# Auth Lab — Зертханалық жұмыс №9–10

**Сайт + API** с аутентификацией, авторизацией и **PostgreSQL**.

## Стек

- Node.js + Express
- PostgreSQL
- JWT + bcrypt
- Роли: `admin` / `customer`
- Красивый фронтенд

---

## 1. Установка PostgreSQL


### Локально

1. Установи PostgreSQL
2. Создай базу:

```sql
CREATE DATABASE auth_lab;
```

---

## 2. Настройка проекта

```bash
# 1. Установить зависимости
npm install

# 2. Проверь файл .env (при необходимости поменяй пароль)
# DB_HOST=localhost
# DB_PORT=5432
# DB_NAME=auth_lab
# DB_USER=postgres
# DB_PASSWORD=postgres

# 3. Создать таблицы + admin
npm run db:init

# 4. Запустить
npm start
```

Открой: **http://localhost:3000**

### Тестовый admin
```
email:    admin@example.com
password: admin123
```

---

## API

| Метод  | URL                    | Доступ          |
|--------|------------------------|-----------------|
| POST   | /api/register          | Все             |
| POST   | /api/login             | Все             |
| GET    | /api/resources         | Все             |
| GET    | /api/profile           | JWT             |
| POST   | /api/resources         | Только **admin**|
| PUT    | /api/resources/:id     | Только **admin**|
| DELETE | /api/resources/:id     | Только **admin**|

Также работают пути `/api/ресурс`.

---

## Структура

```
auth-lab/
├── server.js
├── .env
├── db/
│   ├── pool.js          ← подключение к PostgreSQL
│   └── init.js          ← создание таблиц + seed admin
├── middleware/
│   └── auth.js          ← authenticate + authorize
├── routes/
│   ├── auth.js
│   └── resources.js
└── public/              ← сайт
    ├── index.html
    ├── css/style.css
    └── js/app.js
```

## Таблицы

**users**
- id (UUID)
- name, email, password, role
- created_at

**resources**
- id (UUID)
- title, description, price
- created_by → users.id
- created_at, updated_at

---

## Важно

1. При регистрации роль **всегда** `customer` (см. `routes/auth.js`).
2. Admin создаётся только через `npm run db:init` (доверенный механизм).
3. Middleware проверяет JWT и роль.
4. Данные хранятся в PostgreSQL, а не в памяти.
