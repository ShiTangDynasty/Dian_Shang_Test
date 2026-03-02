const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { authenticateToken } = require('./auth');

// 商家相关路由（待实现）
router.get('/profile', authenticateToken, async (req, res) => {
    res.json({
        success: true,
        message: '商家接口待实现'
    });
});

module.exports = router;





















