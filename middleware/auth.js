const jwt = require('jsonwebtoken');

/**
 * Authentication Middleware
 * 1. Извлекает токен из заголовка Authorization
 * 2. Проверяет наличие токена
 * 3. Проверяет подпись JWT
 * 4. Если токен валидный — сохраняет данные пользователя в req.user
 * 5. Если токен отсутствует или невалидный — возвращает 401
 */
const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Токен отсутствует. Авторизация обязательна.'
      });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Токен отсутствует.'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Сохраняем информацию о пользователе в req.user
    req.user = {
      id: decoded.id,
      email: decoded.email,
      name: decoded.name,
      role: decoded.role
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Недействительный или просроченный токен.',
      error: error.message
    });
  }
};

/**
 * Authorization Middleware (проверка роли)
 * @param {...string} allowedRoles - разрешённые роли
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Пользователь не аутентифицирован.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Доступ запрещён. Недостаточно прав (нужна роль: ' + allowedRoles.join(' или ') + ').'
      });
    }

    next();
  };
};

module.exports = { authenticate, authorize };
