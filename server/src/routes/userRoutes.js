const express = require('express');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { getMe } = require('../controllers/authController');
const {
  updateMe,
  getUserById,
  searchUsers,
  updateMeSchema,
} = require('../controllers/userController');

const router = express.Router();

router.get('/', searchUsers);
router.get('/me', authenticate, getMe);
router.put('/me', authenticate, validate(updateMeSchema), updateMe);
router.get('/:id', getUserById);

module.exports = router;
