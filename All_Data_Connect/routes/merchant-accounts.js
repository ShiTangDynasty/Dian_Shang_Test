/**
 * 商户账户信息路由
 * API路径: /api/admin/merchant-accounts
 */

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { query } = require('../config/database');
const { authenticateToken } = require('./auth');

// 权限验证中间件
const checkAdmin = (req, res, next) => {
    if (req.user && req.user.type === 'admin') {
        next();
    } else {
        return res.status(403).json({
            success: false,
            message: '需要管理员权限'
        });
    }
};

// 组合中间件
const authenticateAdmin = [authenticateToken, checkAdmin];

// =====================================================
// 账户信息列表（支持分页、搜索）
// GET /api/admin/merchant-accounts
// =====================================================
router.get('/', authenticateAdmin, async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            search = '',
            status = ''
        } = req.query;

        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);
        const offset = (pageNum - 1) * limitNum;

        // 构建查询条件
        let whereConditions = [];
        let queryParams = [];

        if (search) {
            whereConditions.push('(a.username LIKE ? OR a.email LIKE ? OR s.shop_name LIKE ?)');
            const searchPattern = `%${search}%`;
            queryParams.push(searchPattern, searchPattern, searchPattern);
        }

        if (status) {
            whereConditions.push('a.status = ?');
            queryParams.push(status);
        }

        const whereClause = whereConditions.length > 0
            ? `WHERE ${whereConditions.join(' AND ')}`
            : '';

        // 获取总数
        const countQuery = `
            SELECT COUNT(*) as total
            FROM merchant_accounts a
            LEFT JOIN merchant_shops s ON a.id = s.account_id
            ${whereClause}
        `;
        const countResult = await query(countQuery, queryParams);
        const total = countResult[0].total;

        // 获取账户列表（关联查询店铺信息）
        const accountsQuery = `
            SELECT
                a.id, a.username, a.email, a.avatar, a.status,
                a.last_login_at, a.created_at, a.updated_at,
                s.shop_name
            FROM merchant_accounts a
            LEFT JOIN merchant_shops s ON a.id = s.account_id
            ${whereClause}
            ORDER BY a.created_at DESC
            LIMIT ? OFFSET ?
        `;
        const accounts = await query(accountsQuery, [...queryParams, limitNum, offset]);

        res.json({
            success: true,
            data: {
                accounts: accounts.map(acc => ({
                    id: acc.id,
                    username: acc.username,
                    email: acc.email,
                    avatar: acc.avatar,
                    status: acc.status,
                    lastLoginAt: acc.last_login_at,
                    createdAt: acc.created_at,
                    updatedAt: acc.updated_at,
                    shopName: acc.shop_name || '-'
                })),
                pagination: {
                    page: pageNum,
                    limit: limitNum,
                    total,
                    totalPages: Math.ceil(total / limitNum)
                }
            }
        });
    } catch (error) {
        console.error('获取账户列表错误:', error);
        res.status(500).json({
            success: false,
            message: '获取账户列表失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// =====================================================
// 检查用户名唯一性（已废弃）
// GET /api/admin/merchant-accounts/check-username
// 注意：商户用户名允许重复，此 API 始终返回可用
// =====================================================
router.get('/check-username', authenticateAdmin, async (req, res) => {
    // 允许用户名重复，始终返回可用
    res.json({
        success: true,
        available: true,
        message: '用户名可用（允许重复）'
    });
});

// =====================================================
// 检查邮箱唯一性
// GET /api/admin/merchant-accounts/check-email
// =====================================================
router.get('/check-email', authenticateAdmin, async (req, res) => {
    try {
        const { email, excludeId } = req.query;

        if (!email || email.length === 0) {
            return res.json({
                success: true,
                available: false,
                message: '邮箱不能为空'
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.json({
                success: true,
                available: false,
                message: '邮箱格式不正确'
            });
        }

        let queryStr = 'SELECT id FROM merchant_accounts WHERE email = ?';
        const params = [email.trim().toLowerCase()];

        if (excludeId) {
            queryStr += ' AND id != ?';
            params.push(parseInt(excludeId));
        }

        const accounts = await query(queryStr, params);

        res.json({
            success: true,
            available: accounts.length === 0,
            message: accounts.length === 0 ? '邮箱可用' : '邮箱已被使用'
        });
    } catch (error) {
        console.error('检查邮箱唯一性错误:', error);
        res.status(500).json({
            success: false,
            message: '检查邮箱时发生错误'
        });
    }
});

// =====================================================
// 获取单个账户信息
// GET /api/admin/merchant-accounts/:id
// =====================================================
router.get('/:id', authenticateAdmin, async (req, res) => {
    try {
        const accountId = parseInt(req.params.id);

        if (isNaN(accountId)) {
            return res.status(400).json({
                success: false,
                message: '无效的账户ID'
            });
        }

        const accounts = await query(
            `SELECT
                a.id, a.username, a.email, a.avatar, a.status,
                a.last_login_at, a.created_at, a.updated_at,
                s.shop_name
             FROM merchant_accounts a
             LEFT JOIN merchant_shops s ON a.id = s.account_id
             WHERE a.id = ?`,
            [accountId]
        );

        if (accounts.length === 0) {
            return res.status(404).json({
                success: false,
                message: '账户不存在'
            });
        }

        const acc = accounts[0];

        res.json({
            success: true,
            data: {
                id: acc.id,
                username: acc.username,
                email: acc.email,
                avatar: acc.avatar,
                status: acc.status,
                lastLoginAt: acc.last_login_at,
                createdAt: acc.created_at,
                updatedAt: acc.updated_at,
                shopName: acc.shop_name || '-'
            }
        });
    } catch (error) {
        console.error('获取账户详情错误:', error);
        res.status(500).json({
            success: false,
            message: '获取账户详情失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// =====================================================
// 更新账户信息
// PUT /api/admin/merchant-accounts/:id
// =====================================================
router.put('/:id', authenticateAdmin, async (req, res) => {
    try {
        const accountId = parseInt(req.params.id);
        const { username, email, status } = req.body;

        if (isNaN(accountId)) {
            return res.status(400).json({
                success: false,
                message: '无效的账户ID'
            });
        }

        // 检查账户是否存在
        const existingAccounts = await query(
            'SELECT id, merchant_id FROM merchant_accounts WHERE id = ?',
            [accountId]
        );

        if (existingAccounts.length === 0) {
            return res.status(404).json({
                success: false,
                message: '账户不存在'
            });
        }

        // 构建更新字段
        const updates = [];
        const values = [];

        if (username !== undefined) {
            const trimmedUsername = username.trim();
            if (!trimmedUsername || trimmedUsername.length === 0 || trimmedUsername.length > 50) {
                return res.status(400).json({
                    success: false,
                    message: '用户名长度应在1-50个字符之间'
                });
            }
            updates.push('username = ?');
            values.push(trimmedUsername);
        }

        if (email !== undefined) {
            const trimmedEmail = email.trim().toLowerCase();
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(trimmedEmail)) {
                return res.status(400).json({
                    success: false,
                    message: '邮箱格式不正确'
                });
            }
            updates.push('email = ?');
            values.push(trimmedEmail);
        }

        if (status !== undefined) {
            let normalizedStatus = status;
            if (status === '正常' || status === 'active') normalizedStatus = 'active';
            else if (status === '禁用' || status === 'disabled' || status === 'inactive') normalizedStatus = 'inactive';
            else if (status === 'banned') normalizedStatus = 'banned';

            if (!['active', 'inactive', 'banned'].includes(normalizedStatus)) {
                return res.status(400).json({
                    success: false,
                    message: `状态值无效: ${status}`
                });
            }
            updates.push('status = ?');
            values.push(normalizedStatus);
        }

        // 检查邮箱唯一性（排除当前账户，允许用户名重复）
        if (email !== undefined) {
            const checkAccounts = await query(
                'SELECT id FROM merchant_accounts WHERE email = ? AND id != ?',
                [email.trim().toLowerCase(), accountId]
            );

            if (checkAccounts.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: '邮箱已被使用'
                });
            }
        }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: '没有要更新的字段'
            });
        }

        updates.push('updated_at = NOW()');
        values.push(accountId);

        // 执行更新
        await query(
            `UPDATE merchant_accounts SET ${updates.join(', ')} WHERE id = ?`,
            values
        );

        res.json({
            success: true,
            message: '账户信息更新成功'
        });
    } catch (error) {
        console.error('更新账户信息错误:', error);
        res.status(500).json({
            success: false,
            message: '更新账户信息失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// =====================================================
// 更新密码
// PUT /api/admin/merchant-accounts/:id/password
// =====================================================
router.put('/:id/password', authenticateAdmin, async (req, res) => {
    try {
        const accountId = parseInt(req.params.id);
        const { password } = req.body;

        if (isNaN(accountId)) {
            return res.status(400).json({
                success: false,
                message: '无效的账户ID'
            });
        }

        if (!password || password.length < 6) {
            return res.status(400).json({
                success: false,
                message: '密码长度至少6位'
            });
        }

        // 检查账户是否存在
        const existingAccounts = await query(
            'SELECT id FROM merchant_accounts WHERE id = ?',
            [accountId]
        );

        if (existingAccounts.length === 0) {
            return res.status(404).json({
                success: false,
                message: '账户不存在'
            });
        }

        // 加密密码
        const hashedPassword = await bcrypt.hash(password, 10);

        await query(
            'UPDATE merchant_accounts SET password = ?, updated_at = NOW() WHERE id = ?',
            [hashedPassword, accountId]
        );

        res.json({
            success: true,
            message: '密码更新成功'
        });
    } catch (error) {
        console.error('更新密码错误:', error);
        res.status(500).json({
            success: false,
            message: '更新密码失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// =====================================================
// 更新头像
// PUT /api/admin/merchant-accounts/:id/avatar
// =====================================================
router.put('/:id/avatar', authenticateAdmin, async (req, res) => {
    try {
        const accountId = parseInt(req.params.id);
        const { avatar } = req.body;

        console.log(`[头像更新] 收到请求: accountId=${accountId}, avatar长度=${avatar ? avatar.length : 0}`);

        if (isNaN(accountId)) {
            return res.status(400).json({
                success: false,
                message: '无效的账户ID'
            });
        }

        // 验证头像数据大小（限制为5MB）
        const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
        if (avatar && avatar.length > MAX_AVATAR_SIZE) {
            return res.status(400).json({
                success: false,
                message: '头像数据过大，请压缩图片后重试'
            });
        }

        // 检查账户是否存在
        const existingAccounts = await query(
            'SELECT id FROM merchant_accounts WHERE id = ?',
            [accountId]
        );

        if (existingAccounts.length === 0) {
            return res.status(404).json({
                success: false,
                message: '账户不存在'
            });
        }

        // 执行更新
        const avatarData = avatar || null;
        console.log(`[头像更新] 执行数据库更新, avatarData是否为null: ${avatarData === null}`);

        await query(
            'UPDATE merchant_accounts SET avatar = ?, updated_at = NOW() WHERE id = ?',
            [avatarData, accountId]
        );

        console.log(`[头像更新] 更新成功`);

        res.json({
            success: true,
            message: '头像更新成功'
        });
    } catch (error) {
        console.error('更新头像错误:', error);
        console.error('错误详情:', {
            message: error.message,
            code: error.code,
            sqlMessage: error.sqlMessage
        });
        res.status(500).json({
            success: false,
            message: '更新头像失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// =====================================================
// 更新账户状态
// PUT /api/admin/merchant-accounts/:id/status
// =====================================================
router.put('/:id/status', authenticateAdmin, async (req, res) => {
    try {
        const accountId = parseInt(req.params.id);
        const { status } = req.body;

        if (isNaN(accountId)) {
            return res.status(400).json({
                success: false,
                message: '无效的账户ID'
            });
        }

        if (!status) {
            return res.status(400).json({
                success: false,
                message: '请提供状态值'
            });
        }

        let normalizedStatus = status;
        if (status === '正常' || status === 'active') normalizedStatus = 'active';
        else if (status === '禁用' || status === 'disabled' || status === 'inactive') normalizedStatus = 'inactive';
        else if (status === 'banned') normalizedStatus = 'banned';

        if (!['active', 'inactive', 'banned'].includes(normalizedStatus)) {
            return res.status(400).json({
                success: false,
                message: `状态值无效: ${status}`
            });
        }

        // 检查账户是否存在
        const existingAccounts = await query(
            'SELECT id FROM merchant_accounts WHERE id = ?',
            [accountId]
        );

        if (existingAccounts.length === 0) {
            return res.status(404).json({
                success: false,
                message: '账户不存在'
            });
        }

        await query(
            'UPDATE merchant_accounts SET status = ?, updated_at = NOW() WHERE id = ?',
            [normalizedStatus, accountId]
        );

        res.json({
            success: true,
            message: '状态更新成功'
        });
    } catch (error) {
        console.error('更新状态错误:', error);
        res.status(500).json({
            success: false,
            message: '更新状态失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// =====================================================
// 删除账户（级联删除店铺信息）
// DELETE /api/admin/merchant-accounts/:id
// =====================================================
router.delete('/:id', authenticateAdmin, async (req, res) => {
    try {
        const accountId = parseInt(req.params.id);

        if (isNaN(accountId)) {
            return res.status(400).json({
                success: false,
                message: '无效的账户ID'
            });
        }

        // 检查账户是否存在
        const existingAccounts = await query(
            'SELECT id FROM merchant_accounts WHERE id = ?',
            [accountId]
        );

        if (existingAccounts.length === 0) {
            return res.status(404).json({
                success: false,
                message: '账户不存在'
            });
        }

        // 由于设置了级联外键，删除账户时会自动删除店铺信息
        await query('DELETE FROM merchant_accounts WHERE id = ?', [accountId]);

        res.json({
            success: true,
            message: '账户删除成功（级联删除店铺信息）'
        });
    } catch (error) {
        console.error('删除账户错误:', error);
        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                success: false,
                message: '无法删除账户，该商户下存在关联数据'
            });
        }
        res.status(500).json({
            success: false,
            message: '删除账户失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// =====================================================
// 创建商户账户（仅创建 merchant_accounts 表数据）
// POST /api/admin/merchant-accounts
// =====================================================
router.post('/', authenticateAdmin, async (req, res) => {
    try {
        const {
            username = '',
            email = '',
            password = '',
            status = 'active',
            avatar = null
        } = req.body;

        const trimmedUsername = username.trim();
        const trimmedEmail = email.trim().toLowerCase();

        // 验证必填字段
        if (!trimmedUsername || !trimmedEmail || !password) {
            return res.status(400).json({
                success: false,
                message: '请填写登录账号、邮箱和密码'
            });
        }

        // 验证用户名长度
        if (trimmedUsername.length === 0 || trimmedUsername.length > 50) {
            return res.status(400).json({
                success: false,
                message: '用户名长度应在1-50个字符之间'
            });
        }

        // 验证邮箱格式
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(trimmedEmail)) {
            return res.status(400).json({
                success: false,
                message: '邮箱格式不正确'
            });
        }

        // 验证密码长度
        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: '密码长度至少6位'
            });
        }

        // 验证状态值
        let normalizedStatus = status;
        if (status === '正常' || status === 'active') {
            normalizedStatus = 'active';
        } else if (status === '禁用' || status === 'disabled' || status === 'inactive') {
            normalizedStatus = 'inactive';
        } else if (status === 'banned') {
            normalizedStatus = 'banned';
        }

        if (!['active', 'inactive', 'banned'].includes(normalizedStatus)) {
            return res.status(400).json({
                success: false,
                message: `状态值无效，有效值为: active, inactive, banned`
            });
        }

        // 验证头像数据大小（限制为5MB）
        const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
        if (avatar && avatar.length > MAX_AVATAR_SIZE) {
            return res.status(400).json({
                success: false,
                message: '头像数据过大，请压缩图片后重试'
            });
        }

        // 检查邮箱是否已存在（允许用户名重复）
        const existingEmails = await query(
            'SELECT id FROM merchant_accounts WHERE email = ?',
            [trimmedEmail]
        );

        if (existingEmails.length > 0) {
            return res.status(409).json({
                success: false,
                message: '邮箱已被使用'
            });
        }

        // 创建账户记录
        const hashedPassword = await bcrypt.hash(password, 10);
        const accountResult = await query(
            `INSERT INTO merchant_accounts
             (username, email, password, avatar, status, merchant_id, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 0, NOW(), NOW())`,
            [trimmedUsername, trimmedEmail, hashedPassword, avatar, normalizedStatus]
        );
        const accountId = accountResult.insertId;

        // 设置 merchant_id = id（用于后续关联店铺）
        await query(
            'UPDATE merchant_accounts SET merchant_id = ? WHERE id = ?',
            [accountId, accountId]
        );

        res.status(201).json({
            success: true,
            message: '商户账户创建成功',
            data: {
                id: accountId,
                merchantId: accountId,
                username: trimmedUsername,
                email: trimmedEmail,
                status: normalizedStatus,
                avatar: avatar
            }
        });
    } catch (error) {
        console.error('创建商户账户错误:', error);

        // 提供更详细的错误信息
        let errorMessage = '创建商户账户失败';
        let errorCode = error.code;

        if (errorCode === 'ER_DUP_ENTRY') {
            errorMessage = '邮箱已被使用';
        } else if (errorCode === 'ER_BAD_FIELD_ERROR') {
            errorMessage = '数据库字段错误，请联系管理员';
        } else if (errorCode === 'ER_DATA_TOO_LONG') {
            errorMessage = '数据长度超过数据库限制';
        } else if (errorCode === 'ER_NO_SUCH_TABLE') {
            errorMessage = '数据库表不存在，请执行迁移脚本';
        }

        res.status(500).json({
            success: false,
            message: errorMessage,
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

module.exports = router;
