const { Router } = require('express');
const { query } = require('express-validator');
const { summary, byCategory, trends, recentActivity } = require('../controllers/dashboardController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');

const router = Router();


router.use(authenticate, authorize('analyst', 'admin'));


router.get('/summary', summary);


router.get(
  '/by-category',
  [query('type').optional().isIn(['income','expense'])],
  validate,
  byCategory
);


router.get(
  '/trends',
  [
    query('period').optional().isIn(['monthly','weekly']),
    query('months').optional().isInt({ min: 1, max: 24 })
  ],
  validate,
  trends
);


router.get(
  '/recent',
  [query('limit').optional().isInt({ min: 1, max: 50 })],
  validate,
  recentActivity
);

module.exports = router;
