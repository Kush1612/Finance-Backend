const { Router } = require('express');
const { body, param, query } = require('express-validator');
const { listRecords, getRecord, createRecord, updateRecord, deleteRecord } = require('../controllers/recordController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');

const router = Router();

router.use(authenticate);


router.get(
  '/',
  [
    query('type').optional().isIn(['income','expense']),
    query('date_from').optional().isDate(),
    query('date_to').optional().isDate(),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 })
  ],
  validate,
  listRecords
);

router.get(
  '/:id',
  [param('id').isUUID()],
  validate,
  getRecord
);


router.post(
  '/',
  authorize('analyst', 'admin'),
  [
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be > 0'),
    body('type').isIn(['income','expense']).withMessage('Type must be income or expense'),
    body('category').trim().notEmpty().withMessage('Category required'),
    body('date').isDate().withMessage('Date must be YYYY-MM-DD'),
    body('notes').optional().trim()
  ],
  validate,
  createRecord
);


router.patch(
  '/:id',
  authorize('analyst', 'admin'),
  [
    param('id').isUUID(),
    body('amount').optional().isFloat({ gt: 0 }),
    body('type').optional().isIn(['income','expense']),
    body('category').optional().trim().notEmpty(),
    body('date').optional().isDate()
  ],
  validate,
  updateRecord
);

router.delete(
  '/:id',
  authorize('admin'),
  [param('id').isUUID()],
  validate,
  deleteRecord
);

module.exports = router;
