const { Router } = require('express');
const { body } = require('express-validator');
const { login, register } = require('../controllers/authController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');

const router = Router();


router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email required'),
    body('password').notEmpty().withMessage('Password required')
  ],
  validate,
  login
);


router.post(
  '/register',
  authenticate,
  authorize('admin'),
  [
    body('name').trim().notEmpty().withMessage('Name required'),
    body('email').isEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 6 }).withMessage('Password min 6 chars'),
    body('role').optional().isIn(['viewer','analyst','admin']).withMessage('Invalid role')
  ],
  validate,
  register
);

module.exports = router;
