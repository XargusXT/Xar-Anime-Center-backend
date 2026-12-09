const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// POST /api/login
router.post('/', authController.login);
router.post('/create', authController.create);
router.post('/getUser', authController.getUser);
router.post('/getUserSetting', authController.setting);


module.exports = router;