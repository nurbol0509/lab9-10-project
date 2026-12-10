const express = require('express');
const { query } = require('../db/pool');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/resources  (и /api/ресурс)
 * Публичный
 */
async function listResources(req, res) {
  try {
    const result = await query(
      `SELECT id, title, description, price, created_by, created_at, updated_at
       FROM resources
       ORDER BY created_at DESC`
    );

    const data = result.rows.map(r => ({
      id: r.id,
      title: r.title,
      description: r.description,
      price: Number(r.price),
      createdBy: r.created_by,
      createdAt: r.created_at,
      updatedAt: r.updated_at
    }));

    return res.status(200).json({
      success: true,
      count: data.length,
      data
    });
  } catch (error) {
    console.error('List resources error:', error);
    return res.status(500).json({ success: false, message: 'Ошибка сервера' });
  }
}

router.get('/resources', listResources);
router.get('/ресурс', listResources);

/**
 * GET /api/profile
 * Только аутентифицированные
 */
router.get('/profile', authenticate, async (req, res) => {
  try {
    // Можно дополнительно сходить в БД за свежими данными
    const result = await query(
      `SELECT id, name, email, role, created_at FROM users WHERE id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Пользователь не найден' });
    }

    const u = result.rows[0];
    return res.status(200).json({
      success: true,
      message: 'Профиль пользователя',
      user: {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        createdAt: u.created_at
      }
    });
  } catch (error) {
    console.error('Profile error:', error);
    return res.status(500).json({ success: false, message: 'Ошибка сервера' });
  }
});

/**
 * POST /api/resources  — только admin
 */
async function createResource(req, res) {
  try {
    const { title, description, price } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        message: 'Поле title обязательно'
      });
    }

    const result = await query(
      `INSERT INTO resources (title, description, price, created_by)
       VALUES ($1, $2, $3, $4)
       RETURNING id, title, description, price, created_by, created_at`,
      [
        title.trim(),
        description || '',
        price || 0,
        req.user.id
      ]
    );

    const r = result.rows[0];

    return res.status(201).json({
      success: true,
      message: 'Ресурс успешно создан',
      data: {
        id: r.id,
        title: r.title,
        description: r.description,
        price: Number(r.price),
        createdBy: r.created_by,
        createdAt: r.created_at
      }
    });
  } catch (error) {
    console.error('Create resource error:', error);
    return res.status(500).json({ success: false, message: 'Ошибка сервера' });
  }
}

router.post('/resources', authenticate, authorize('admin'), createResource);
router.post('/ресурс', authenticate, authorize('admin'), createResource);

/**
 * PUT /api/resources/:id  — только admin
 */
async function updateResource(req, res) {
  try {
    const { id } = req.params;
    const { title, description, price } = req.body;

    // Проверяем существование
    const existing = await query(`SELECT id FROM resources WHERE id = $1`, [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Ресурс не найден' });
    }

    const result = await query(
      `UPDATE resources
       SET title       = COALESCE($1, title),
           description = COALESCE($2, description),
           price       = COALESCE($3, price),
           updated_at  = NOW()
       WHERE id = $4
       RETURNING id, title, description, price, created_by, created_at, updated_at`,
      [
        title !== undefined ? title.trim() : null,
        description !== undefined ? description : null,
        price !== undefined ? price : null,
        id
      ]
    );

    const r = result.rows[0];

    return res.status(200).json({
      success: true,
      message: 'Ресурс обновлён',
      data: {
        id: r.id,
        title: r.title,
        description: r.description,
        price: Number(r.price),
        createdBy: r.created_by,
        createdAt: r.created_at,
        updatedAt: r.updated_at
      }
    });
  } catch (error) {
    console.error('Update resource error:', error);
    return res.status(500).json({ success: false, message: 'Ошибка сервера' });
  }
}

router.put('/resources/:id', authenticate, authorize('admin'), updateResource);
router.put('/ресурс/:id', authenticate, authorize('admin'), updateResource);

/**
 * DELETE /api/resources/:id  — только admin
 */
async function deleteResource(req, res) {
  try {
    const { id } = req.params;

    const result = await query(
      `DELETE FROM resources WHERE id = $1
       RETURNING id, title, description, price, created_by, created_at`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Ресурс не найден' });
    }

    const r = result.rows[0];

    return res.status(200).json({
      success: true,
      message: 'Ресурс удалён',
      data: {
        id: r.id,
        title: r.title,
        description: r.description,
        price: Number(r.price),
        createdBy: r.created_by,
        createdAt: r.created_at
      }
    });
  } catch (error) {
    console.error('Delete resource error:', error);
    return res.status(500).json({ success: false, message: 'Ошибка сервера' });
  }
}

router.delete('/resources/:id', authenticate, authorize('admin'), deleteResource);
router.delete('/ресурс/:id', authenticate, authorize('admin'), deleteResource);

module.exports = router;
