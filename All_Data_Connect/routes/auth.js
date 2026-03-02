const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/database');

// 用户注册
router.post('/register', async (req, res) => {
    try {
        const { username = '', email = '', password = '' } = req.body;

        const trimmedUsername = username.trim();
        const trimmedEmail = email.trim().toLowerCase();
        const rawPassword = password;

        // 验证输入
        if (!trimmedUsername || !trimmedEmail || !rawPassword) {
            return res.status(400).json({
                success: false,
                message: '请填写所有字段'
            });
        }

        if (trimmedUsername.length === 0) {
            return res.status(400).json({
                success: false,
                message: '用户名不能为空'
            });
        }
        if (trimmedUsername.length > 26) {
            return res.status(400).json({
                success: false,
                message: '用户名长度不能超过26个字符'
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(trimmedEmail)) {
            return res.status(400).json({
                success: false,
                message: '邮箱格式不正确'
            });
        }

        if (rawPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: '密码长度至少6位'
            });
        }

        // 检查用户名是否已存在
        const existingUser = await query(
            'SELECT id FROM users WHERE username = ? OR email = ?',
            [trimmedUsername, trimmedEmail]
        );

        if (existingUser.length > 0) {
            return res.status(409).json({
                success: false,
                message: '用户名或邮箱已存在'
            });
        }

        // 加密密码
        const hashedPassword = await bcrypt.hash(rawPassword, 10);

        // 创建用户
        const result = await query(
            'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
            [trimmedUsername, trimmedEmail, hashedPassword]
        );

        res.status(201).json({
            success: true,
            message: '注册成功',
            data: {
                id: result.insertId,
                username: trimmedUsername,
                email: trimmedEmail,
                createdAt: new Date().toISOString()
            }
        });
    } catch (error) {
        console.error('注册错误:', error);
        res.status(500).json({
            success: false,
            message: '注册失败'
        });
    }
});

// 用户登录
router.post('/login', async (req, res) => {
    try {
        const { usernameOrEmail = '', password = '' } = req.body;

        if (!usernameOrEmail.trim() || !password) {
            return res.status(400).json({
                success: false,
                message: '请填写用户名和密码'
            });
        }

        // 查找用户
        const users = await query(
            'SELECT id, username, email, password, avatar, phone, status, created_at, updated_at FROM users WHERE username = ? OR email = ?',
            [usernameOrEmail.trim(), usernameOrEmail.trim()]
        );

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: '用户不存在'
            });
        }

        const user = users[0];

        // 验证密码
        if (!user.password) {
            console.error('用户密码字段为空:', user.id);
            return res.status(500).json({
                success: false,
                message: '用户数据异常，请联系管理员'
            });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: '密码错误'
            });
        }

        // 生成 JWT Token
        const token = jwt.sign(
            { id: user.id, username: user.username },
            process.env.JWT_SECRET || 'default_secret_key_change_in_production',
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );

        // 返回用户信息（不包含密码）
        const userWithoutPassword = {
            id: user.id,
            username: user.username,
            email: user.email,
            avatar: user.avatar || null,
            phone: user.phone || null,
            status: user.status || 'active',
            created_at: user.created_at,
            updated_at: user.updated_at || user.created_at
        };

        res.json({
            success: true,
            message: '登录成功',
            data: {
                user: userWithoutPassword,
                token
            }
        });
    } catch (error) {
        console.error('登录错误:', error);
        console.error('错误堆栈:', error.stack);
        console.error('请求体:', req.body);
        res.status(500).json({
            success: false,
            message: '登录失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 验证 Token（中间件）
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: '未提供认证令牌'
        });
    }

    jwt.verify(token, process.env.JWT_SECRET || 'default_secret_key_change_in_production', (err, user) => {
        if (err) {
            return res.status(403).json({
                success: false,
                message: '令牌无效或已过期'
            });
        }
        req.user = user;
        next();
    });
};

// 获取当前用户信息
router.get('/me', authenticateToken, async (req, res) => {
    try {
        const users = await query(
            'SELECT id, username, email, avatar, phone, status, created_at FROM users WHERE id = ?',
            [req.user.id]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: '用户不存在'
            });
        }

        res.json({
            success: true,
            data: users[0]
        });
    } catch (error) {
        console.error('获取用户信息错误:', error);
        res.status(500).json({
            success: false,
            message: '获取用户信息失败'
        });
    }
});

module.exports = router;
module.exports.authenticateToken = authenticateToken;



