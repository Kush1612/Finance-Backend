const { Router } = require('express');
const { body, param, query } = require('express-validator');
const { listUsers, getUser, updateUser, deleteUser } = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');

const router = Router();


router.use(authenticate);


router.get(
  '/',
  authorize('admin'),
  [
    query('role').optional().isIn(['viewer','analyst','admin']),
    query('status').optional().isIn(['active','inactive']),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 })
  ],
  validate,
  listUsers
);


router.get(
  '/:id',
  [param('id').isUUID()],
  validate,
  getUser
);


router.patch(
  '/:id',
  [
    param('id').isUUID(),
    body('name').optional().trim().notEmpty(),
    body('email').optional().isEmail(),
    body('password').optional().isLength({ min: 6 }),
    body('role').optional().isIn(['viewer','analyst','admin']),
    body('status').optional().isIn(['active','inactive'])
  ],
  validate,
  updateUser
);


router.delete(
  '/:id',
  authorize('admin'),
  [param('id').isUUID()],
  validate,
  deleteUser
);

module.exports = router;
