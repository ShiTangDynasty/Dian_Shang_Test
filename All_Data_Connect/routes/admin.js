const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query, getConnection } = require('../config/database');
const { authenticateToken } = require('./auth');

// 管理员权限验证中间件（需要在 authenticateToken 之后使用）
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

// 组合中间件：先验证 token，再检查管理员权限
const authenticateAdmin = [authenticateToken, checkAdmin];

// 导入商户管理路由
const merchantAccountsRouter = require('./merchant-accounts');
const merchantShopsRouter = require('./merchant-shops');

// 注册商户管理路由
router.use('/merchant-accounts', merchantAccountsRouter);
router.use('/merchant-shops', merchantShopsRouter);

// ==================== 联立查询API ====================

// 获取完整商户信息（账户+店铺）- 改用 merchant_accounts 和 merchant_shops 表
router.get('/merchants/:id/full', authenticateToken, async (req, res) => {
    try {
        const accountId = parseInt(req.params.id);

        if (isNaN(accountId)) {
            return res.status(400).json({
                success: false,
                message: '无效的账户ID'
            });
        }

        // 获取账户信息
        const accounts = await query(
            `SELECT id, merchant_id, username, email, avatar, status, last_login_at, created_at, updated_at
             FROM merchant_accounts WHERE id = ?`,
            [accountId]
        );

        // 获取店铺信息
        const shops = await query(
            `SELECT id, account_id, shop_name, logo, description,
                    contact_name, contact_phone, contact_email, phone,
                    province, province_code, city, city_code,
                    district, district_code, address_detail,
                    rating, followers_count, created_at, updated_at
             FROM merchant_shops WHERE account_id = ?`,
            [accountId]
        );

        if (accounts.length === 0) {
            return res.status(404).json({
                success: false,
                message: '商户账户不存在'
            });
        }

        const account = accounts[0];
        const shop = shops[0] || null;

        res.json({
            success: true,
            data: {
                id: account.id,
                account: {
                    id: account.id,
                    merchantId: account.merchant_id,
                    username: account.username,
                    email: account.email,
                    avatar: account.avatar,
                    status: account.status,
                    lastLoginAt: account.last_login_at,
                    createdAt: account.created_at,
                    updatedAt: account.updated_at
                },
                shop: shop ? {
                    id: shop.id,
                    accountId: shop.account_id,
                    shopName: shop.shop_name,
                    logo: shop.logo,
                    description: shop.description,
                    contactName: shop.contact_name,
                    contactPhone: shop.contact_phone,
                    contactEmail: shop.contact_email,
                    phone: shop.phone,
                    address: {
                        province: shop.province || '',
                        provinceCode: shop.province_code || '',
                        city: shop.city || '',
                        cityCode: shop.city_code || '',
                        district: shop.district || '',
                        districtCode: shop.district_code || '',
                        detail: shop.address_detail || ''
                    },
                    rating: parseFloat(shop.rating) || 0.00,
                    followersCount: shop.followers_count || 0,
                    createdAt: shop.created_at,
                    updatedAt: shop.updated_at
                } : null,
                createdAt: account.created_at,
                updatedAt: account.updated_at
            }
        });
    } catch (error) {
        console.error('获取完整商户信息错误:', error);
        res.status(500).json({
            success: false,
            message: '获取商户信息失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 获取完整商户列表（联立查询）- 改用 merchant_accounts 和 merchant_shops 表
router.get('/merchants/full-list', authenticateToken, async (req, res) => {
    try {
        const { page = 1, limit = 10, search = '' } = req.query;
        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);
        const offset = (pageNum - 1) * limitNum;

        // 联立查询完整商户信息
        let whereConditions = [];
        let queryParams = [];

        if (search) {
            whereConditions.push('(a.username LIKE ? OR a.email LIKE ? OR s.shop_name LIKE ?)');
            const searchPattern = `%${search}%`;
            queryParams.push(searchPattern, searchPattern, searchPattern);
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

        // 获取联立数据
        const merchantsQuery = `
            SELECT
                a.id, a.username, a.email, a.avatar, a.status, a.last_login_at,
                a.created_at, a.updated_at,
                s.id AS shop_id, s.shop_name, s.logo, s.description,
                s.contact_name, s.contact_phone, s.contact_email,
                s.rating, s.followers_count
            FROM merchant_accounts a
            LEFT JOIN merchant_shops s ON a.id = s.account_id
            ${whereClause}
            ORDER BY a.created_at DESC
            LIMIT ? OFFSET ?
        `;
        const merchants = await query(merchantsQuery, [...queryParams, limitNum, offset]);

        // 格式化返回数据
        const formattedMerchants = merchants.map(m => ({
            id: m.id,
            username: m.username || '',
            email: m.email || '',
            contactName: m.contact_name || '',
            contactPhone: m.contact_phone || '',
            status: m.status || 'active',
            shopName: m.shop_name || '',
            logo: m.logo || '',
            rating: parseFloat(m.rating) || 0.00,
            followersCount: m.followers_count || 0,
            createdAt: m.created_at,
            updatedAt: m.updated_at
        }));

        res.json({
            success: true,
            data: {
                data: formattedMerchants,
                pagination: {
                    page: pageNum,
                    limit: limitNum,
                    total,
                    totalPages: Math.ceil(total / limitNum)
                }
            }
        });
    } catch (error) {
        console.error('获取完整商户列表错误:', error);
        res.status(500).json({
            success: false,
            message: '获取商户列表失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 创建完整商户（同时创建账户和店铺）- 改用 merchant_accounts 和 merchant_shops 表
router.post('/merchants/full', authenticateToken, checkAdmin, async (req, res) => {
    const {
        // 账户信息
        username = '',
        email = '',
        password = '',
        status = 'active',
        avatar = null,
        // 店铺信息
        shop_name = '',
        contact_name = '',
        contact_phone = '',
        contact_email = '',
        address = null
    } = req.body;

    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedShopName = shop_name.trim();
    const trimmedContactName = (contact_name || '').trim();
    const trimmedContactPhone = (contact_phone || '').trim();
    const trimmedContactEmail = (contact_email || '').trim().toLowerCase();

    // 验证必填字段
    if (!trimmedUsername || !trimmedEmail || !password || !trimmedShopName) {
        return res.status(400).json({
            success: false,
            message: '请填写登录账号、邮箱、密码和店铺名称'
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

    // 解析地址数据
    let province = '', provinceCode = '', city = '', cityCode = '';
    let district = '', districtCode = '', addressDetail = '';

    if (address) {
        province = address.province || '';
        provinceCode = address.provinceCode || '';
        city = address.city || '';
        cityCode = address.cityCode || '';
        district = address.district || '';
        districtCode = address.districtCode || '';
        addressDetail = address.detail || '';
    }

    // 获取数据库连接，使用连接对象执行事务
    let connection;
    try {
        connection = await getConnection();
        await connection.beginTransaction();

        // 1. 检查用户名或邮箱是否已存在
        const [existingUsers] = await connection.query(
            'SELECT id FROM merchant_accounts WHERE username = ? OR email = ?',
            [trimmedUsername, trimmedEmail]
        );

        if (existingUsers.length > 0) {
            await connection.rollback();
            return res.status(409).json({
                success: false,
                message: '用户名或邮箱已被使用'
            });
        }

        // 2. 创建账户记录
        const hashedPassword = await bcrypt.hash(password, 10);
        const [accountResult] = await connection.query(
            `INSERT INTO merchant_accounts
             (username, email, password, avatar, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, NOW(), NOW())`,
            [trimmedUsername, trimmedEmail, hashedPassword, avatar, normalizedStatus]
        );
        const accountId = accountResult.insertId;

        // 3. 创建店铺记录（关联新创建的账户）
        await connection.query(
            `INSERT INTO merchant_shops
             (account_id, shop_name, contact_name, contact_phone, contact_email,
              province, province_code, city, city_code, district, district_code, address_detail,
              created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
            [
                accountId, trimmedShopName, trimmedContactName, trimmedContactPhone, trimmedContactEmail,
                province, provinceCode, city, cityCode, district, districtCode, addressDetail
            ]
        );

        // 提交事务
        await connection.commit();

        res.status(201).json({
            success: true,
            message: '商户创建成功',
            data: {
                id: accountId,
                username: trimmedUsername,
                email: trimmedEmail,
                status: normalizedStatus,
                shopName: trimmedShopName,
                contactName: trimmedContactName,
                contactPhone: trimmedContactPhone
            }
        });
    } catch (error) {
        // 回滚事务
        if (connection) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error('回滚事务失败:', rollbackError);
            }
        }
        console.error('创建商户错误:', error);

        // 提供更详细的错误信息
        let errorMessage = '创建商户失败';
        let errorCode = error.code;

        if (errorCode === 'ER_DUP_ENTRY') {
            errorMessage = '用户名或邮箱已被使用';
        } else if (errorCode === 'ER_BAD_FIELD_ERROR') {
            errorMessage = '数据库字段错误，请联系管理员';
        } else if (errorCode === 'ER_DATA_TOO_LONG') {
            errorMessage = '数据长度超过数据库限制';
        } else if (errorCode === 'ER_NO_REFERENCED_ROW_2' || errorCode === 'ER_NO_REFERENCED_ROW') {
            errorMessage = '关联数据不存在';
        } else if (errorCode === 'ER_NO_SUCH_TABLE') {
            errorMessage = '数据库表不存在，请执行迁移脚本创建 merchant_accounts 和 merchant_shops 表';
        }

        res.status(500).json({
            success: false,
            message: errorMessage,
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    } finally {
        // 释放连接
        if (connection) {
            connection.release();
        }
    }
});

// 管理员登录
router.post('/login', async (req, res) => {
    try {
        const { username = '', password = '' } = req.body;

        if (!username.trim() || !password) {
            return res.status(400).json({
                success: false,
                message: '请填写用户名和密码'
            });
        }

        // 查找管理员
        const admins = await query(
            'SELECT id, username, email, password, role, status, created_at, updated_at FROM admins WHERE username = ? OR email = ?',
            [username.trim(), username.trim()]
        );

        if (admins.length === 0) {
            return res.status(401).json({
                success: false,
                message: '管理员不存在'
            });
        }

        const admin = admins[0];

        if (admin.status && admin.status !== 'active') {
            return res.status(403).json({
                success: false,
                message: '管理员账号已被禁用'
            });
        }

        // 验证密码（支持明文或 bcrypt 加密，便于初始导入）
        let isPasswordValid = false;

        if (admin.password) {
            // 先尝试按加密密码校验
            try {
                isPasswordValid = await bcrypt.compare(password, admin.password);
            } catch (e) {
                isPasswordValid = false;
            }

            // 如果加密校验失败，再回退明文比较（仅限早期测试数据）
            if (!isPasswordValid && admin.password === password) {
                isPasswordValid = true;
            }
        }

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: '密码错误'
            });
        }

        // 生成管理员 JWT
        const token = jwt.sign(
            { id: admin.id, username: admin.username, role: admin.role || 'admin', type: 'admin' },
            process.env.JWT_SECRET || 'default_secret_key_change_in_production',
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );

        const adminWithoutPassword = {
            id: admin.id,
            username: admin.username,
            email: admin.email,
            role: admin.role || 'admin',
            status: admin.status || 'active',
            created_at: admin.created_at,
            updated_at: admin.updated_at || admin.created_at
        };

        res.json({
            success: true,
            message: '登录成功',
            data: {
                admin: adminWithoutPassword,
                token
            }
        });
    } catch (error) {
        console.error('管理员登录错误:', error);
        res.status(500).json({
            success: false,
            message: '登录失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// ==================== 用户管理 API ====================

// 获取用户列表（支持分页、搜索、筛选）
router.get('/users', authenticateToken, checkAdmin, async (req, res) => {
    try {
        const { page = 1, limit = 10, search = '', status = '' } = req.query;
        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);
        const offset = (pageNum - 1) * limitNum;

        // 构建查询条件
        let whereConditions = [];
        let queryParams = [];

        if (search) {
            whereConditions.push('(username LIKE ? OR email LIKE ? OR phone LIKE ?)');
            const searchPattern = `%${search}%`;
            queryParams.push(searchPattern, searchPattern, searchPattern);
        }

        if (status) {
            whereConditions.push('status = ?');
            queryParams.push(status);
        }

        const whereClause = whereConditions.length > 0 
            ? `WHERE ${whereConditions.join(' AND ')}` 
            : '';

        // 获取总数
        const countQuery = `SELECT COUNT(*) as total FROM users ${whereClause}`;
        const countResult = await query(countQuery, queryParams);
        const total = countResult[0].total;

        // 获取用户列表
        const usersQuery = `
            SELECT id, username, email, avatar, phone, status, gender, created_at, updated_at 
            FROM users 
            ${whereClause}
            ORDER BY created_at DESC 
            LIMIT ? OFFSET ?
        `;
        const users = await query(usersQuery, [...queryParams, limitNum, offset]);

        res.json({
            success: true,
            data: {
                users,
                pagination: {
                    page: pageNum,
                    limit: limitNum,
                    total,
                    totalPages: Math.ceil(total / limitNum)
                }
            }
        });
    } catch (error) {
        console.error('获取用户列表错误:', error);
        res.status(500).json({
            success: false,
            message: '获取用户列表失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 检查用户名唯一性
router.get('/users/check-username/:username', authenticateToken, checkAdmin, async (req, res) => {
    try {
        const username = req.params.username.trim();
        const excludeUserId = req.query.excludeId ? parseInt(req.query.excludeId) : null;
        
        if (!username || username.length === 0) {
            return res.json({
                success: true,
                available: false,
                message: '用户名不能为空'
            });
        }
        if (username.length > 26) {
            return res.json({
                success: true,
                available: false,
                message: '用户名长度不能超过26个字符'
            });
        }
        
        // 构建查询条件
        let query = 'SELECT id FROM users WHERE username = ?';
        let params = [username];
        
        // 如果提供了 excludeId（编辑用户时），排除当前用户
        if (excludeUserId) {
            query += ' AND id != ?';
            params.push(excludeUserId);
        }
        
        const users = await query(query, params);
        
        return res.json({
            success: true,
            available: users.length === 0,
            message: users.length === 0 ? '用户名可用' : '用户名已被使用'
        });
    } catch (error) {
        console.error('检查用户名唯一性错误:', error);
        return res.status(500).json({
            success: false,
            available: false,
            message: '检查用户名时发生错误'
        });
    }
});

// 获取单个用户详情
router.get('/users/:id', authenticateToken, checkAdmin, async (req, res) => {
    try {
        const userId = parseInt(req.params.id);

        if (isNaN(userId)) {
            return res.status(400).json({
                success: false,
                message: '无效的用户ID'
            });
        }

        const users = await query(
            'SELECT id, username, email, avatar, phone, status, gender, created_at, updated_at FROM users WHERE id = ?',
            [userId]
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
        console.error('获取用户详情错误:', error);
        res.status(500).json({
            success: false,
            message: '获取用户详情失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 创建用户
router.post('/users', authenticateToken, checkAdmin, async (req, res) => {
    try {
        const { username = '', email = '', password = '', phone = '', status = 'active', avatar = null, gender = 'unknown' } = req.body;

        const trimmedUsername = username.trim();
        const trimmedEmail = email.trim().toLowerCase();

        // 验证必填字段
        if (!trimmedUsername || !trimmedEmail || !password) {
            return res.status(400).json({
                success: false,
                message: '请填写用户名、邮箱和密码'
            });
        }

        // 验证用户名长度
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

        // 验证状态值（数据库中的状态值：active, inactive, banned）
        let normalizedStatus = status;
        if (status === '正常' || status === 'active') {
            normalizedStatus = 'active';
        } else if (status === '禁用' || status === 'disabled' || status === 'inactive') {
            normalizedStatus = 'inactive';
        } else if (status === 'banned') {
            normalizedStatus = 'banned';
        }
        
        if (normalizedStatus && !['active', 'inactive', 'banned'].includes(normalizedStatus)) {
            return res.status(400).json({
                success: false,
                message: `状态值无效: ${status}，有效值为: active, inactive, banned`
            });
        }

        // 验证性别值
        if (gender && !['male', 'female', 'other', 'unknown'].includes(gender)) {
            return res.status(400).json({
                success: false,
                message: `性别值无效: ${gender}，有效值为: male, female, other, unknown`
            });
        }

        // 检查用户名或邮箱是否已存在
        const existingUsers = await query(
            'SELECT id FROM users WHERE username = ? OR email = ?',
            [trimmedUsername, trimmedEmail]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                success: false,
                message: '用户名或邮箱已被使用'
            });
        }

        // 加密密码
        const hashedPassword = await bcrypt.hash(password, 10);

        // 插入用户
        const result = await query(
            'INSERT INTO users (username, email, password, avatar, phone, status, gender, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())',
            [trimmedUsername, trimmedEmail, hashedPassword, avatar || null, phone || null, normalizedStatus || 'active', gender || 'unknown']
        );

        // 获取创建的用户信息
        const newUsers = await query(
            'SELECT id, username, email, avatar, phone, status, gender, created_at, updated_at FROM users WHERE id = ?',
            [result.insertId]
        );

        res.status(201).json({
            success: true,
            message: '用户创建成功',
            data: newUsers[0]
        });
    } catch (error) {
        console.error('创建用户错误:', error);
        res.status(500).json({
            success: false,
            message: '创建用户失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 更新用户信息
router.put('/users/:id', authenticateToken, checkAdmin, async (req, res) => {
    try {
        const userId = parseInt(req.params.id);
        const { username, email, password, phone, status, avatar, gender } = req.body;

        if (isNaN(userId)) {
            return res.status(400).json({
                success: false,
                message: '无效的用户ID'
            });
        }

        // 检查用户是否存在
        const existingUsers = await query(
            'SELECT id FROM users WHERE id = ?',
            [userId]
        );

        if (existingUsers.length === 0) {
            return res.status(404).json({
                success: false,
                message: '用户不存在'
            });
        }

        // 构建更新字段
        const updates = [];
        const values = [];

        if (username !== undefined) {
            const trimmedUsername = username.trim();
            if (!trimmedUsername || trimmedUsername.length === 0) {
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

        if (phone !== undefined) {
            updates.push('phone = ?');
            values.push(phone || null);
        }

        if (status !== undefined) {
            // 数据库中的状态值：active, inactive, banned
            // 前端可能发送 '正常' 或 'active'，需要统一转换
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
                    message: `状态值无效: ${status}，有效值为: active, inactive, banned`
                });
            }
            updates.push('status = ?');
            values.push(normalizedStatus);
        }

        if (avatar !== undefined) {
            // 验证头像数据大小（MEDIUMTEXT 字段最大 16MB）
            // Base64 编码会增加约 33% 大小，设置合理限制为 5MB 原始数据（约 6.5MB Base64 字符串）
            const MAX_AVATAR_SIZE = 6.5 * 1024 * 1024; // 6.5MB Base64 字符串
            if (avatar && avatar.length > MAX_AVATAR_SIZE) {
                return res.status(400).json({
                    success: false,
                    message: '头像数据过大，请压缩图片后重试（建议图片大小不超过 5MB）'
                });
            }
            updates.push('avatar = ?');
            values.push(avatar || null);
        }

        if (gender !== undefined) {
            // 验证性别值
            if (!['male', 'female', 'other', 'unknown'].includes(gender)) {
                return res.status(400).json({
                    success: false,
                    message: `性别值无效: ${gender}，有效值为: male, female, other, unknown`
                });
            }
            updates.push('gender = ?');
            values.push(gender);
        }

        if (password !== undefined && password !== '') {
            if (password.length < 6) {
                return res.status(400).json({
                    success: false,
                    message: '密码长度至少6位'
                });
            }
            const hashedPassword = await bcrypt.hash(password, 10);
            updates.push('password = ?');
            values.push(hashedPassword);
        }

        // 检查用户名和邮箱唯一性（排除当前用户）
        // 只有当实际要更新 username 或 email 时才检查
        if (username !== undefined || email !== undefined) {
            const checkConditions = [];
            const checkParams = [];
            
            if (username !== undefined) {
                checkConditions.push('username = ?');
                checkParams.push(username.trim());
            }
            if (email !== undefined) {
                checkConditions.push('email = ?');
                checkParams.push(email.trim().toLowerCase());
            }
            
            if (checkConditions.length > 0) {
                checkParams.push(userId);
                const checkUsers = await query(
                    `SELECT id FROM users WHERE (${checkConditions.join(' OR ')}) AND id != ?`,
                    checkParams
                );

                if (checkUsers.length > 0) {
                    return res.status(409).json({
                        success: false,
                        message: '用户名或邮箱已被使用'
                    });
                }
            }
        }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: '没有要更新的字段'
            });
        }

        updates.push('updated_at = NOW()');
        values.push(userId);

        // 执行更新
        await query(
            `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
            values
        );

        // 获取更新后的用户信息
        const updatedUsers = await query(
            'SELECT id, username, email, avatar, phone, status, gender, created_at, updated_at FROM users WHERE id = ?',
            [userId]
        );

        res.json({
            success: true,
            message: '用户更新成功',
            data: updatedUsers[0]
        });
    } catch (error) {
        console.error('更新用户错误:', error);
        console.error('错误详情:', {
            message: error.message,
            stack: error.stack,
            userId: req.params.id,
            body: req.body,
            updates: typeof updates !== 'undefined' ? updates : '未定义',
            values: typeof values !== 'undefined' ? values : '未定义'
        });
        
        // 如果是数据库错误，提供更详细的错误信息
        let errorMessage = '更新用户失败';
        if (error.code === 'ER_DUP_ENTRY') {
            errorMessage = '用户名或邮箱已被使用';
        } else if (error.code === 'ER_BAD_FIELD_ERROR') {
            errorMessage = '数据库字段错误，请联系管理员';
        } else if (error.code === 'ER_DATA_TOO_LONG') {
            errorMessage = '数据长度超过限制';
        }
        
        res.status(500).json({
            success: false,
            message: errorMessage,
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 删除用户
router.delete('/users/:id', authenticateToken, checkAdmin, async (req, res) => {
    try {
        const userId = parseInt(req.params.id);

        if (isNaN(userId)) {
            return res.status(400).json({
                success: false,
                message: '无效的用户ID'
            });
        }

        // 检查用户是否存在
        const existingUsers = await query(
            'SELECT id FROM users WHERE id = ?',
            [userId]
        );

        if (existingUsers.length === 0) {
            return res.status(404).json({
                success: false,
                message: '用户不存在'
            });
        }

        // 删除用户（硬删除）
        await query('DELETE FROM users WHERE id = ?', [userId]);

        res.json({
            success: true,
            message: '用户删除成功'
        });
    } catch (error) {
        console.error('删除用户错误:', error);
        res.status(500).json({
            success: false,
            message: '删除用户失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// ==================== 商户管理 API - 改用 merchant_accounts 和 merchant_shops 表 ====================

// 获取商户列表（支持分页、搜索、筛选）
router.get('/merchants', authenticateToken, checkAdmin, async (req, res) => {
    try {
        const { page = 1, limit = 10, search = '', status = '' } = req.query;
        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);
        const offset = (pageNum - 1) * limitNum;

        // 构建查询条件
        let whereConditions = [];
        let queryParams = [];

        if (search) {
            whereConditions.push('(s.shop_name LIKE ? OR a.username LIKE ? OR a.email LIKE ? OR s.contact_phone LIKE ?)');
            const searchPattern = `%${search}%`;
            queryParams.push(searchPattern, searchPattern, searchPattern, searchPattern);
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

        // 获取商户列表
        const merchantsQuery = `
            SELECT
                a.id, a.username, a.email, a.avatar, a.status, a.created_at, a.updated_at,
                s.shop_name, s.contact_name, s.contact_phone, s.contact_email,
                s.province, s.province_code, s.city, s.city_code,
                s.district, s.district_code, s.address_detail,
                s.rating, s.followers_count
            FROM merchant_accounts a
            LEFT JOIN merchant_shops s ON a.id = s.account_id
            ${whereClause}
            ORDER BY a.created_at DESC
            LIMIT ? OFFSET ?
        `;
        const merchants = await query(merchantsQuery, [...queryParams, limitNum, offset]);

        // 格式化返回数据
        const formattedMerchants = merchants.map(merchant => ({
            id: merchant.id,
            name: merchant.shop_name || merchant.username,
            contact: merchant.contact_name || merchant.username,
            phone: merchant.contact_phone,
            email: merchant.contact_email || merchant.email,
            // 地址信息
            address: {
                province: merchant.province || '',
                provinceCode: merchant.province_code || '',
                city: merchant.city || '',
                cityCode: merchant.city_code || '',
                district: merchant.district || '',
                districtCode: merchant.district_code || '',
                detail: merchant.address_detail || ''
            },
            username: merchant.username,
            avatar: merchant.avatar,
            rating: parseFloat(merchant.rating) || 0.00,
            followersCount: merchant.followers_count || 0,
            status: merchant.status,
            createdAt: merchant.created_at,
            updatedAt: merchant.updated_at
        }));

        res.json({
            success: true,
            data: {
                merchants: formattedMerchants,
                pagination: {
                    page: pageNum,
                    limit: limitNum,
                    total,
                    totalPages: Math.ceil(total / limitNum)
                }
            }
        });
    } catch (error) {
        console.error('获取商户列表错误:', error);
        res.status(500).json({
            success: false,
            message: '获取商户列表失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 检查商户用户名唯一性 - 改用 merchant_accounts 表
// 注意：此 API 已废弃，商户用户名允许重复，邮箱必须唯一
router.get('/merchants/check-username/:username', authenticateToken, checkAdmin, async (req, res) => {
    // 允许用户名重复，始终返回可用
    return res.json({
        success: true,
        available: true,
        message: '用户名可用（允许重复）'
    });
});

// 获取单个商户详情 - 改用 merchant_accounts 和 merchant_shops 表
router.get('/merchants/:id', authenticateToken, checkAdmin, async (req, res) => {
    try {
        const accountId = parseInt(req.params.id);

        if (isNaN(accountId)) {
            return res.status(400).json({
                success: false,
                message: '无效的商户ID'
            });
        }

        // 获取账户信息
        const accounts = await query(
            `SELECT id, username, email, avatar, status, created_at, updated_at
             FROM merchant_accounts WHERE id = ?`,
            [accountId]
        );

        if (accounts.length === 0) {
            return res.status(404).json({
                success: false,
                message: '商户不存在'
            });
        }

        // 获取店铺信息
        const shops = await query(
            `SELECT shop_name, contact_name, contact_phone, contact_email, phone,
                    province, province_code, city, city_code, district, district_code, address_detail,
                    rating, followers_count
             FROM merchant_shops WHERE account_id = ?`,
            [accountId]
        );

        const account = accounts[0];
        const shop = shops[0] || {};

        // 格式化返回数据
        const addressData = {
            province: shop.province || '',
            provinceCode: shop.province_code || '',
            city: shop.city || '',
            cityCode: shop.city_code || '',
            district: shop.district || '',
            districtCode: shop.district_code || '',
            detail: shop.address_detail || ''
        };

        const formattedMerchant = {
            id: account.id,
            // 账户信息
            account: {
                username: account.username,
                email: account.email,
                avatar: account.avatar,
                status: account.status,
                createdAt: account.created_at,
                updatedAt: account.updated_at
            },
            // 基本信息
            info: {
                shopName: shop.shop_name || '',
                contactName: shop.contact_name || '',
                contactPhone: shop.contact_phone || '',
                contactEmail: shop.contact_email || '',
                phone: shop.phone || '',
                address: addressData,
                rating: parseFloat(shop.rating) || 0.00,
                followersCount: shop.followers_count || 0
            },
            // 地址信息
            address: addressData,
            // 兼容字段
            name: shop.shop_name || account.username,
            contact: shop.contact_name || account.username,
            phone: shop.contact_phone || shop.phone,
            email: shop.contact_email || account.email,
            username: account.username,
            avatar: account.avatar,
            rating: parseFloat(shop.rating) || 0.00,
            followersCount: shop.followers_count || 0,
            status: account.status,
            createdAt: account.created_at,
            updatedAt: account.updated_at
        };

        res.json({
            success: true,
            data: formattedMerchant
        });
    } catch (error) {
        console.error('获取商户详情错误:', error);
        res.status(500).json({
            success: false,
            message: '获取商户详情失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 创建商户 - 改用 merchant_accounts 和 merchant_shops 表
router.post('/merchants', authenticateToken, checkAdmin, async (req, res) => {
    try {
        const {
            name, contact, phone, email,
            address,  // 兼容旧字段：单一地址字符串
            addressData,  // 新字段：省市区详细地址对象
            username, password, status = 'active'
        } = req.body;

        // 解析地址数据
        let province = '', provinceCode = '', city = '', cityCode = '';
        let district = '', districtCode = '', addressDetail = '';

        if (addressData) {
            // 新结构：对象形式
            province = addressData.province || '';
            provinceCode = addressData.provinceCode || '';
            city = addressData.city || '';
            cityCode = addressData.cityCode || '';
            district = addressData.district || '';
            districtCode = addressData.districtCode || '';
            addressDetail = addressData.detail || '';
        } else if (address) {
            // 兼容旧结构：字符串形式，保存到详细地址字段
            addressDetail = address;
        }

        const trimmedUsername = (username || '').trim();
        const trimmedEmail = (email || '').trim().toLowerCase();
        const shopName = (name || '').trim();
        const contactName = (contact || '').trim();

        // 验证必填字段
        if (!shopName || !trimmedEmail || !trimmedUsername || !password) {
            return res.status(400).json({
                success: false,
                message: '请填写商户名称、邮箱、用户名和密码'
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

        if (normalizedStatus && !['active', 'inactive', 'banned'].includes(normalizedStatus)) {
            return res.status(400).json({
                success: false,
                message: `状态值无效: ${status}，有效值为: active, inactive, banned`
            });
        }

        // 检查用户名或邮箱是否已存在
        const existingAccounts = await query(
            'SELECT id FROM merchant_accounts WHERE username = ? OR email = ?',
            [trimmedUsername, trimmedEmail]
        );

        if (existingAccounts.length > 0) {
            return res.status(409).json({
                success: false,
                message: '用户名或邮箱已被使用'
            });
        }

        // 加密密码
        const hashedPassword = await bcrypt.hash(password, 10);

        // 创建账户
        const accountResult = await query(
            `INSERT INTO merchant_accounts (username, email, password, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, NOW(), NOW())`,
            [trimmedUsername, trimmedEmail, hashedPassword, normalizedStatus || 'active']
        );
        const accountId = accountResult.insertId;

        // 创建店铺
        await query(
            `INSERT INTO merchant_shops
             (account_id, shop_name, contact_name, contact_phone, contact_email, phone,
              province, province_code, city, city_code, district, district_code, address_detail,
              created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
            [
                accountId, shopName, contactName, contact || null, email || null, phone || null,
                province, provinceCode, city, cityCode, district, districtCode, addressDetail || null
            ]
        );

        // 获取创建的商户信息
        const newAccounts = await query(
            `SELECT id, username, email, status, created_at, updated_at
             FROM merchant_accounts WHERE id = ?`,
            [accountId]
        );

        const newShops = await query(
            `SELECT shop_name, contact_name, contact_phone,
                    province, province_code, city, city_code, district, district_code, address_detail
             FROM merchant_shops WHERE account_id = ?`,
            [accountId]
        );

        const account = newAccounts[0];
        const shop = newShops[0] || {};

        const addressDataResult = {
            province: shop.province || '',
            provinceCode: shop.province_code || '',
            city: shop.city || '',
            cityCode: shop.city_code || '',
            district: shop.district || '',
            districtCode: shop.district_code || '',
            detail: shop.address_detail || ''
        };

        const formattedMerchant = {
            id: account.id,
            name: shop.shop_name,
            contact: shop.contact_name || account.username,
            phone: shop.contact_phone,
            email: account.email,
            address: addressDataResult,
            username: account.username,
            status: account.status,
            createdAt: account.created_at,
            updatedAt: account.updated_at
        };

        res.status(201).json({
            success: true,
            message: '商户创建成功',
            data: formattedMerchant
        });
    } catch (error) {
        console.error('创建商户错误:', error);
        res.status(500).json({
            success: false,
            message: '创建商户失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 更新商户信息 - 改用 merchant_accounts 和 merchant_shops 表
router.put('/merchants/:id', authenticateToken, checkAdmin, async (req, res) => {
    try {
        const accountId = parseInt(req.params.id);
        const {
            name, contact, phone, email,
            address,  // 兼容旧字段
            addressData,  // 新字段
            username, password, status
        } = req.body;

        // 解析地址数据
        let province, provinceCode, city, cityCode, district, districtCode, addressDetail;
        if (addressData !== undefined) {
            province = addressData.province || '';
            provinceCode = addressData.provinceCode || '';
            city = addressData.city || '';
            cityCode = addressData.cityCode || '';
            district = addressData.district || '';
            districtCode = addressData.districtCode || '';
            addressDetail = addressData.detail || '';
        }

        if (isNaN(accountId)) {
            return res.status(400).json({
                success: false,
                message: '无效的商户ID'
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
                message: '商户不存在'
            });
        }

        // 构建账户更新字段
        const accountUpdates = [];
        const accountValues = [];

        if (username !== undefined) {
            const trimmedUsername = username.trim();
            if (!trimmedUsername || trimmedUsername.length === 0 || trimmedUsername.length > 50) {
                return res.status(400).json({
                    success: false,
                    message: '用户名长度应在1-50个字符之间'
                });
            }
            accountUpdates.push('username = ?');
            accountValues.push(trimmedUsername);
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
            accountUpdates.push('email = ?');
            accountValues.push(trimmedEmail);
        }

        if (status !== undefined) {
            let normalizedStatus = status;
            if (status === '正常' || status === 'active') {
                normalizedStatus = 'active';
            } else if (status === '禁用' || status === 'disabled' || status === 'inactive') {
                normalizedStatus = 'inactive';
            } else if (status === 'banned') {
                normalizedStatus = 'banned';
            }

            if (normalizedStatus && !['active', 'inactive', 'banned'].includes(normalizedStatus)) {
                return res.status(400).json({
                    success: false,
                    message: `状态值无效: ${status}，有效值为: active, inactive, banned`
                });
            }
            accountUpdates.push('status = ?');
            accountValues.push(normalizedStatus);
        }

        if (password !== undefined && password !== '') {
            if (password.length < 6) {
                return res.status(400).json({
                    success: false,
                    message: '密码长度至少6位'
                });
            }
            const hashedPassword = await bcrypt.hash(password, 10);
            accountUpdates.push('password = ?');
            accountValues.push(hashedPassword);
        }

        // 检查用户名和邮箱唯一性（排除当前账户）
        if (username !== undefined || email !== undefined) {
            const checkConditions = [];
            const checkParams = [];

            if (username !== undefined) {
                checkConditions.push('username = ?');
                checkParams.push(username.trim());
            }
            if (email !== undefined) {
                checkConditions.push('email = ?');
                checkParams.push(email.trim().toLowerCase());
            }

            if (checkConditions.length > 0) {
                checkParams.push(accountId);
                const checkAccounts = await query(
                    `SELECT id FROM merchant_accounts WHERE (${checkConditions.join(' OR ')}) AND id != ?`,
                    checkParams
                );

                if (checkAccounts.length > 0) {
                    return res.status(409).json({
                        success: false,
                        message: '用户名或邮箱已被使用'
                    });
                }
            }
        }

        // 执行账户更新
        if (accountUpdates.length > 0) {
            accountUpdates.push('updated_at = NOW()');
            accountValues.push(accountId);
            await query(
                `UPDATE merchant_accounts SET ${accountUpdates.join(', ')} WHERE id = ?`,
                accountValues
            );
        }

        // 构建店铺更新字段
        const shopUpdates = [];
        const shopValues = [];

        if (name !== undefined) {
            const shopName = name.trim();
            if (!shopName) {
                return res.status(400).json({
                    success: false,
                    message: '商户名称不能为空'
                });
            }
            shopUpdates.push('shop_name = ?');
            shopValues.push(shopName);
        }

        if (contact !== undefined) {
            shopUpdates.push('contact_name = ?');
            shopValues.push(contact ? contact.trim() : null);
        }

        if (phone !== undefined) {
            shopUpdates.push('contact_phone = ?');
            shopValues.push(phone ? phone.trim() : null);
        }

        if (email !== undefined) {
            shopUpdates.push('contact_email = ?');
            shopValues.push(email ? email.trim().toLowerCase() : null);
        }

        // 处理地址字段更新
        if (addressData !== undefined) {
            shopUpdates.push('province = ?');
            shopValues.push(province || null);
            shopUpdates.push('province_code = ?');
            shopValues.push(provinceCode || null);
            shopUpdates.push('city = ?');
            shopValues.push(city || null);
            shopUpdates.push('city_code = ?');
            shopValues.push(cityCode || null);
            shopUpdates.push('district = ?');
            shopValues.push(district || null);
            shopUpdates.push('district_code = ?');
            shopValues.push(districtCode || null);
            shopUpdates.push('address_detail = ?');
            shopValues.push(addressDetail || null);
        } else if (address !== undefined) {
            shopUpdates.push('address_detail = ?');
            shopValues.push(address || null);
        }

        // 执行店铺更新
        if (shopUpdates.length > 0) {
            shopUpdates.push('updated_at = NOW()');
            shopValues.push(accountId);
            await query(
                `UPDATE merchant_shops SET ${shopUpdates.join(', ')} WHERE account_id = ?`,
                shopValues
            );
        }

        if (accountUpdates.length === 0 && shopUpdates.length === 0) {
            return res.status(400).json({
                success: false,
                message: '没有要更新的字段'
            });
        }

        // 获取更新后的商户信息
        const updatedAccounts = await query(
            `SELECT id, username, email, status, created_at, updated_at
             FROM merchant_accounts WHERE id = ?`,
            [accountId]
        );

        const updatedShops = await query(
            `SELECT shop_name, contact_name, contact_phone, contact_email,
                    province, province_code, city, city_code, district, district_code, address_detail
             FROM merchant_shops WHERE account_id = ?`,
            [accountId]
        );

        const account = updatedAccounts[0];
        const shop = updatedShops[0] || {};

        const updatedAddressData = {
            province: shop.province || '',
            provinceCode: shop.province_code || '',
            city: shop.city || '',
            cityCode: shop.city_code || '',
            district: shop.district || '',
            districtCode: shop.district_code || '',
            detail: shop.address_detail || ''
        };

        const formattedMerchant = {
            id: account.id,
            name: shop.shop_name,
            contact: shop.contact_name || account.username,
            phone: shop.contact_phone,
            email: account.email,
            address: updatedAddressData,
            username: account.username,
            status: account.status,
            createdAt: account.created_at,
            updatedAt: account.updated_at
        };

        res.json({
            success: true,
            message: '商户更新成功',
            data: formattedMerchant
        });
    } catch (error) {
        console.error('更新商户错误:', error);
        res.status(500).json({
            success: false,
            message: '更新商户失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 删除商户 - 改用 merchant_accounts 和 merchant_shops 表
router.delete('/merchants/:id', authenticateToken, checkAdmin, async (req, res) => {
    try {
        const accountId = parseInt(req.params.id);

        if (isNaN(accountId)) {
            return res.status(400).json({
                success: false,
                message: '无效的商户ID'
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
                message: '商户不存在'
            });
        }

        // 删除账户（由于设置了级联外键，会自动删除店铺信息）
        await query('DELETE FROM merchant_accounts WHERE id = ?', [accountId]);

        res.json({
            success: true,
            message: '商户删除成功'
        });
    } catch (error) {
        console.error('删除商户错误:', error);
        // 检查是否是外键约束错误
        if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === '23000') {
            return res.status(409).json({
                success: false,
                message: '无法删除商户，该商户下存在商品或其他关联数据'
            });
        }
        res.status(500).json({
            success: false,
            message: '删除商户失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 更新商户账户信息（登录账户、密码、头像）- 改用 merchant_accounts 表
router.put('/merchants/:id/account', authenticateToken, checkAdmin, async (req, res) => {
    try {
        const accountId = parseInt(req.params.id);
        const { username, email, password, avatar } = req.body;

        if (isNaN(accountId)) {
            return res.status(400).json({
                success: false,
                message: '无效的商户ID'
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
                message: '商户不存在'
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

        if (password !== undefined && password !== '') {
            if (password.length < 6) {
                return res.status(400).json({
                    success: false,
                    message: '密码长度至少6位'
                });
            }
            const hashedPassword = await bcrypt.hash(password, 10);
            updates.push('password = ?');
            values.push(hashedPassword);
        }

        if (avatar !== undefined) {
            updates.push('avatar = ?');
            values.push(avatar || null);
        }

        // 检查用户名和邮箱唯一性（排除当前账户）
        if (username !== undefined || email !== undefined) {
            const checkConditions = [];
            const checkParams = [];

            if (username !== undefined) {
                checkConditions.push('username = ?');
                checkParams.push(username.trim());
            }
            if (email !== undefined) {
                checkConditions.push('email = ?');
                checkParams.push(email.trim().toLowerCase());
            }

            if (checkConditions.length > 0) {
                checkParams.push(accountId);
                const checkAccounts = await query(
                    `SELECT id FROM merchant_accounts WHERE (${checkConditions.join(' OR ')}) AND id != ?`,
                    checkParams
                );

                if (checkAccounts.length > 0) {
                    return res.status(409).json({
                        success: false,
                        message: '用户名或邮箱已被使用'
                    });
                }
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
            message: '商户账户信息更新成功'
        });
    } catch (error) {
        console.error('更新商户账户信息错误:', error);
        res.status(500).json({
            success: false,
            message: '更新商户账户信息失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 更新商户基本信息（店铺信息、联系人、评分、粉丝量等）- 改用 merchant_shops 表
router.put('/merchants/:id/info', authenticateToken, checkAdmin, async (req, res) => {
    try {
        const accountId = parseInt(req.params.id);
        const {
            shopName, contactName, contactPhone, contactEmail, phone,
            address,  // 兼容旧字段
            addressData,  // 新字段：省市区详细地址对象
            rating, followersCount
        } = req.body;

        // 解析地址数据
        let province, provinceCode, city, cityCode, district, districtCode, addressDetail;
        if (addressData !== undefined) {
            province = addressData.province || '';
            provinceCode = addressData.provinceCode || '';
            city = addressData.city || '';
            cityCode = addressData.cityCode || '';
            district = addressData.district || '';
            districtCode = addressData.districtCode || '';
            addressDetail = addressData.detail || '';
        }

        if (isNaN(accountId)) {
            return res.status(400).json({
                success: false,
                message: '无效的商户ID'
            });
        }

        // 检查店铺是否存在
        const existingShops = await query(
            'SELECT id FROM merchant_shops WHERE account_id = ?',
            [accountId]
        );

        if (existingShops.length === 0) {
            return res.status(404).json({
                success: false,
                message: '商户店铺信息不存在'
            });
        }

        // 构建更新字段
        const updates = [];
        const values = [];

        if (shopName !== undefined) {
            const trimmedShopName = shopName.trim();
            if (!trimmedShopName) {
                return res.status(400).json({
                    success: false,
                    message: '店铺名称不能为空'
                });
            }
            updates.push('shop_name = ?');
            values.push(trimmedShopName);
        }

        if (contactName !== undefined) {
            updates.push('contact_name = ?');
            values.push(contactName ? contactName.trim() : null);
        }

        if (contactPhone !== undefined) {
            updates.push('contact_phone = ?');
            values.push(contactPhone ? contactPhone.trim() : null);
        }

        if (contactEmail !== undefined) {
            const trimmedContactEmail = contactEmail ? contactEmail.trim().toLowerCase() : null;
            if (trimmedContactEmail) {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(trimmedContactEmail)) {
                    return res.status(400).json({
                        success: false,
                        message: '联系人邮箱格式不正确'
                    });
                }
            }
            updates.push('contact_email = ?');
            values.push(trimmedContactEmail);
        }

        if (phone !== undefined) {
            updates.push('phone = ?');
            values.push(phone ? phone.trim() : null);
        }

        // 处理地址字段更新（兼容旧字段和新结构）
        if (addressData !== undefined) {
            // 新结构：更新省市区详细地址字段
            updates.push('province = ?');
            values.push(province || null);
            updates.push('province_code = ?');
            values.push(provinceCode || null);
            updates.push('city = ?');
            values.push(city || null);
            updates.push('city_code = ?');
            values.push(cityCode || null);
            updates.push('district = ?');
            values.push(district || null);
            updates.push('district_code = ?');
            values.push(districtCode || null);
            updates.push('address_detail = ?');
            values.push(addressDetail || null);
        } else if (address !== undefined) {
            // 兼容旧结构：只更新详细地址字段
            updates.push('address_detail = ?');
            values.push(address ? address.trim() : null);
        }

        if (rating !== undefined) {
            const ratingValue = parseFloat(rating);
            if (isNaN(ratingValue) || ratingValue < 0 || ratingValue > 5) {
                return res.status(400).json({
                    success: false,
                    message: '评分必须在0.00到5.00之间'
                });
            }
            updates.push('rating = ?');
            values.push(ratingValue);
        }

        if (followersCount !== undefined) {
            const followersValue = parseInt(followersCount);
            if (isNaN(followersValue) || followersValue < 0) {
                return res.status(400).json({
                    success: false,
                    message: '粉丝量必须是非负整数'
                });
            }
            updates.push('followers_count = ?');
            values.push(followersValue);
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
            `UPDATE merchant_shops SET ${updates.join(', ')} WHERE account_id = ?`,
            values
        );

        res.json({
            success: true,
            message: '商户基本信息更新成功'
        });
    } catch (error) {
        console.error('更新商户基本信息错误:', error);
        res.status(500).json({
            success: false,
            message: '更新商户基本信息失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

module.exports = router;





