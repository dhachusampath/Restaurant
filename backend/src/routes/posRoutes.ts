import { Router } from 'express';
import {
  placeOrderHandler,
  updateTableHandler,
  getMenuHandler,
  getActivityLogsHandler,
} from '../controllers/posController.js';
import { verifyJWT, requireRole } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimiter.js';
import { pool } from '../config/db.js';

const router = Router();

// Token bucket: max 10 requests burst, refills 1 token per second
const orderRateLimiter = createRateLimiter({
  maxTokens: 10,
  refillRatePerSec: 1,
});

// Get cached/DB menu items by category (any authenticated staff role)
router.get('/menu/:category', verifyJWT, getMenuHandler);

// Create a new menu item (MANAGER, ADMIN only)
router.post(
  '/menu',
  verifyJWT,
  requireRole(['MANAGER', 'ADMIN']),
  async (req, res) => {
    try {
      const { name, category, price, available = true } = req.body;
      const numericPrice = Number(price);

      if (!name || !category || Number.isNaN(numericPrice)) {
        return res.status(400).json({ error: 'name, category, and valid price are required' });
      }

      const result = await pool.query(
        `INSERT INTO menu_items (name, category, price, available)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [String(name).trim(), String(category).trim(), numericPrice, Boolean(available)]
      );

      return res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error('Failed to create menu item:', err);
      return res.status(500).json({ error: 'Failed to create menu item' });
    }
  }
);

// Place a new order (WAITER, MANAGER, ADMIN + rate limited)
router.post(
  '/orders',
  verifyJWT,
  requireRole(['WAITER', 'MANAGER', 'ADMIN']),
  orderRateLimiter,
  placeOrderHandler
);

// Update table status & capacity (WAITER, MANAGER, ADMIN)
router.put(
  '/tables/:tableNumber',
  verifyJWT,
  requireRole(['WAITER', 'MANAGER', 'ADMIN']),
  updateTableHandler
);

// View recent audit/activity logs (MANAGER, ADMIN only)
router.get(
  '/activities',
  verifyJWT,
  requireRole(['MANAGER', 'ADMIN']),
  getActivityLogsHandler
);

export default router;