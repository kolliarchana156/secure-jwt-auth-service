const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authenticateToken = require('../middleware/authMiddleware');

router.get('/profile', authenticateToken, authController.getProfile);
router.get('/verify-token', authController.verifyToken);

module.exports = router;
