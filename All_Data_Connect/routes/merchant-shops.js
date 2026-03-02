/**
 * 商户店铺信息路由
 * API路径: /api/admin/merchant-shops
 */

const express = require('express');
const router = express.Router();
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
// 店铺信息列表（支持分页、搜索）
// GET /api/admin/merchant-shops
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
            whereConditions.push('(s.shop_name LIKE ? OR s.contact_name LIKE ? OR a.username LIKE ?)');
            const searchPattern = `%${search}%`;
            queryParams.push(searchPattern, searchPattern, searchPattern);
        }

        const whereClause = whereConditions.length > 0
            ? `WHERE ${whereConditions.join(' AND ')}`
            : '';

        // 获取总数
        const countQuery = `
            SELECT COUNT(*) as total
            FROM merchant_shops s
            LEFT JOIN merchant_accounts a ON s.account_id = a.id
            ${whereClause}
        `;
        const countResult = await query(countQuery, queryParams);
        const total = countResult[0].total;

        // 获取店铺列表（关联查询账户信息）
        const shopsQuery = `
            SELECT
                s.id, s.account_id, s.shop_name, s.logo, s.description,
                s.contact_name, s.contact_phone, s.contact_email, s.phone,
                s.province, s.province_code, s.city, s.city_code,
                s.district, s.district_code, s.address_detail,
                s.rating, s.followers_count, s.status, s.notice, s.operating_hours,
                s.created_at, s.updated_at,
                a.username AS account_username, a.status AS account_status
            FROM merchant_shops s
            LEFT JOIN merchant_accounts a ON s.account_id = a.id
            ${whereClause}
            ORDER BY s.created_at DESC
            LIMIT ? OFFSET ?
        `;
        const shops = await query(shopsQuery, [...queryParams, limitNum, offset]);

        // 格式化返回数据
        const formattedShops = shops.map(shop => {
            // 解析营业时间 JSON
            let operatingHours = [];
            if (shop.operating_hours) {
                try {
                    operatingHours = typeof shop.operating_hours === 'string'
                        ? JSON.parse(shop.operating_hours)
                        : shop.operating_hours;
                } catch (e) {
                    console.warn('解析营业时间失败:', e);
                    operatingHours = [];
                }
            }

            return {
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
                status: shop.status !== undefined ? shop.status : 0,
                notice: shop.notice || '',
                operatingHours: operatingHours,
                createdAt: shop.created_at,
                updatedAt: shop.updated_at,
                accountUsername: shop.account_username || '-',
                accountStatus: shop.account_status || 'active'
            };
        });

        res.json({
            success: true,
            data: {
                shops: formattedShops,
                pagination: {
                    page: pageNum,
                    limit: limitNum,
                    total,
                    totalPages: Math.ceil(total / limitNum)
                }
            }
        });
    } catch (error) {
        console.error('获取店铺列表错误:', error);
        res.status(500).json({
            success: false,
            message: '获取店铺列表失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// =====================================================
// 获取单个店铺信息
// GET /api/admin/merchant-shops/:id
// =====================================================
router.get('/:id', authenticateAdmin, async (req, res) => {
    try {
        const shopId = parseInt(req.params.id);

        if (isNaN(shopId)) {
            return res.status(400).json({
                success: false,
                message: '无效的店铺ID'
            });
        }

        const shops = await query(
            `SELECT
                s.id, s.account_id, s.shop_name, s.logo, s.description,
                s.contact_name, s.contact_phone, s.contact_email, s.phone,
                s.province, s.province_code, s.city, s.city_code,
                s.district, s.district_code, s.address_detail,
                s.rating, s.followers_count, s.status, s.notice, s.operating_hours,
                s.created_at, s.updated_at,
                a.username AS account_username, a.status AS account_status
             FROM merchant_shops s
             LEFT JOIN merchant_accounts a ON s.account_id = a.id
             WHERE s.id = ?`,
            [shopId]
        );

        if (shops.length === 0) {
            return res.status(404).json({
                success: false,
                message: '店铺不存在'
            });
        }

        const shop = shops[0];

        // 解析营业时间 JSON
        let operatingHours = [];
        if (shop.operating_hours) {
            try {
                operatingHours = typeof shop.operating_hours === 'string'
                    ? JSON.parse(shop.operating_hours)
                    : shop.operating_hours;
            } catch (e) {
                console.warn('解析营业时间失败:', e);
                operatingHours = [];
            }
        }

        res.json({
            success: true,
            data: {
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
                status: shop.status !== undefined ? shop.status : 0,
                notice: shop.notice || '',
                operatingHours: operatingHours,
                createdAt: shop.created_at,
                updatedAt: shop.updated_at,
                accountUsername: shop.account_username || '-',
                accountStatus: shop.account_status || 'active'
            }
        });
    } catch (error) {
        console.error('获取店铺详情错误:', error);
        res.status(500).json({
            success: false,
            message: '获取店铺详情失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// =====================================================
// 根据账户ID获取店铺信息
// GET /api/admin/merchant-shops/by-account/:accountId
// =====================================================
router.get('/by-account/:accountId', authenticateAdmin, async (req, res) => {
    try {
        const accountId = parseInt(req.params.accountId);

        if (isNaN(accountId)) {
            return res.status(400).json({
                success: false,
                message: '无效的账户ID'
            });
        }

        // 先获取账户信息
        const accounts = await query(
            'SELECT id FROM merchant_accounts WHERE id = ?',
            [accountId]
        );

        if (accounts.length === 0) {
            return res.status(404).json({
                success: false,
                message: '账户不存在'
            });
        }

        // 再获取店铺信息
        const shops = await query(
            `SELECT
                s.id, s.account_id, s.shop_name, s.logo, s.description,
                s.contact_name, s.contact_phone, s.contact_email, s.phone,
                s.province, s.province_code, s.city, s.city_code,
                s.district, s.district_code, s.address_detail,
                s.rating, s.followers_count, s.status, s.notice, s.operating_hours,
                s.created_at, s.updated_at
             FROM merchant_shops s
             WHERE s.account_id = ?`,
            [accountId]
        );

        if (shops.length === 0) {
            return res.status(404).json({
                success: false,
                message: '店铺信息不存在'
            });
        }

        const shop = shops[0];

        // 解析营业时间 JSON
        let operatingHours = [];
        if (shop.operating_hours) {
            try {
                operatingHours = typeof shop.operating_hours === 'string'
                    ? JSON.parse(shop.operating_hours)
                    : shop.operating_hours;
            } catch (e) {
                console.warn('解析营业时间失败:', e);
                operatingHours = [];
            }
        }

        res.json({
            success: true,
            data: {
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
                status: shop.status !== undefined ? shop.status : 0,
                notice: shop.notice || '',
                operatingHours: operatingHours,
                createdAt: shop.created_at,
                updatedAt: shop.updated_at
            }
        });
    } catch (error) {
        console.error('根据账户获取店铺信息错误:', error);
        res.status(500).json({
            success: false,
            message: '获取店铺信息失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// =====================================================
// 更新店铺信息
// PUT /api/admin/merchant-shops/:id
// =====================================================
router.put('/:id', authenticateAdmin, async (req, res) => {
    try {
        const shopId = parseInt(req.params.id);
        const {
            shopName,
            description,
            contactName,
            contactPhone,
            contactEmail,
            phone,
            address,
            addressData,
            rating,
            followersCount,
            status,
            notice,
            operatingHours
        } = req.body;

        if (isNaN(shopId)) {
            return res.status(400).json({
                success: false,
                message: '无效的店铺ID'
            });
        }

        // 检查店铺是否存在
        const existingShops = await query(
            'SELECT id FROM merchant_shops WHERE id = ?',
            [shopId]
        );

        if (existingShops.length === 0) {
            return res.status(404).json({
                success: false,
                message: '店铺不存在'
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

        if (description !== undefined) {
            updates.push('description = ?');
            values.push(description ? description.trim() : null);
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
            const trimmedEmail = contactEmail ? contactEmail.trim().toLowerCase() : null;
            if (trimmedEmail) {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(trimmedEmail)) {
                    return res.status(400).json({
                        success: false,
                        message: '联系人邮箱格式不正确'
                    });
                }
            }
            updates.push('contact_email = ?');
            values.push(trimmedEmail);
        }

        if (phone !== undefined) {
            updates.push('phone = ?');
            values.push(phone ? phone.trim() : null);
        }

        // 处理地址字段更新
        if (addressData !== undefined) {
            updates.push('province = ?');
            values.push(addressData.province || null);
            updates.push('province_code = ?');
            values.push(addressData.provinceCode || null);
            updates.push('city = ?');
            values.push(addressData.city || null);
            updates.push('city_code = ?');
            values.push(addressData.cityCode || null);
            updates.push('district = ?');
            values.push(addressData.district || null);
            updates.push('district_code = ?');
            values.push(addressData.districtCode || null);
            updates.push('address_detail = ?');
            values.push(addressData.detail || null);
        } else if (address !== undefined) {
            // 兼容旧结构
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

        // 店铺状态 (0: 营业中, 1: 已打烊)
        if (status !== undefined) {
            const statusValue = parseInt(status);
            if (isNaN(statusValue) || (statusValue !== 0 && statusValue !== 1)) {
                return res.status(400).json({
                    success: false,
                    message: '店铺状态值无效'
                });
            }
            updates.push('status = ?');
            values.push(statusValue);
        }

        // 店铺公告
        if (notice !== undefined) {
            updates.push('notice = ?');
            values.push(notice ? String(notice).trim() : null);
        }

        // 营业时间 (JSON数组)
        if (operatingHours !== undefined) {
            if (operatingHours === null || (Array.isArray(operatingHours) && operatingHours.length === 0)) {
                updates.push('operating_hours = ?');
                values.push(null);
            } else if (Array.isArray(operatingHours)) {
                try {
                    const operatingHoursJson = JSON.stringify(operatingHours);
                    updates.push('operating_hours = ?');
                    values.push(operatingHoursJson);
                } catch (e) {
                    console.warn('营业时间JSON序列化失败:', e);
                    // 使用字符串形式存储，避免 JSON 类型兼容性问题
                    updates.push('operating_hours = ?');
                    values.push(String(operatingHours));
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
        values.push(shopId);

        // 执行更新
        await query(
            `UPDATE merchant_shops SET ${updates.join(', ')} WHERE id = ?`,
            values
        );

        res.json({
            success: true,
            message: '店铺信息更新成功'
        });
    } catch (error) {
        console.error('更新店铺信息错误:', error);
        console.error('SQL:', `UPDATE merchant_shops SET ${updates.join(', ')} WHERE id = ?`);
        console.error('Values:', values);
        res.status(500).json({
            success: false,
            message: '更新店铺信息失败: ' + error.message,
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// =====================================================
// 更新店铺Logo
// PUT /api/admin/merchant-shops/:id/logo
// =====================================================
router.put('/:id/logo', authenticateAdmin, async (req, res) => {
    try {
        const shopId = parseInt(req.params.id);
        const { logo } = req.body;

        if (isNaN(shopId)) {
            return res.status(400).json({
                success: false,
                message: '无效的店铺ID'
            });
        }

        // 检查店铺是否存在
        const existingShops = await query(
            'SELECT id FROM merchant_shops WHERE id = ?',
            [shopId]
        );

        if (existingShops.length === 0) {
            return res.status(404).json({
                success: false,
                message: '店铺不存在'
            });
        }

        await query(
            'UPDATE merchant_shops SET logo = ?, updated_at = NOW() WHERE id = ?',
            [logo || null, shopId]
        );

        res.json({
            success: true,
            message: 'Logo更新成功'
        });
    } catch (error) {
        console.error('更新Logo错误:', error);
        res.status(500).json({
            success: false,
            message: '更新Logo失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// =====================================================
// 更新店铺评分
// PUT /api/admin/merchant-shops/:id/rating
// =====================================================
router.put('/:id/rating', authenticateAdmin, async (req, res) => {
    try {
        const shopId = parseInt(req.params.id);
        const { rating } = req.body;

        if (isNaN(shopId)) {
            return res.status(400).json({
                success: false,
                message: '无效的店铺ID'
            });
        }

        const ratingValue = parseFloat(rating);
        if (isNaN(ratingValue) || ratingValue < 0 || ratingValue > 5) {
            return res.status(400).json({
                success: false,
                message: '评分必须在0.00到5.00之间'
            });
        }

        // 检查店铺是否存在
        const existingShops = await query(
            'SELECT id FROM merchant_shops WHERE id = ?',
            [shopId]
        );

        if (existingShops.length === 0) {
            return res.status(404).json({
                success: false,
                message: '店铺不存在'
            });
        }

        await query(
            'UPDATE merchant_shops SET rating = ?, updated_at = NOW() WHERE id = ?',
            [ratingValue, shopId]
        );

        res.json({
            success: true,
            message: '评分更新成功'
        });
    } catch (error) {
        console.error('更新评分错误:', error);
        res.status(500).json({
            success: false,
            message: '更新评分失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// =====================================================
// 更新粉丝数量
// PUT /api/admin/merchant-shops/:id/followers
// =====================================================
router.put('/:id/followers', authenticateAdmin, async (req, res) => {
    try {
        const shopId = parseInt(req.params.id);
        const { followers } = req.body;

        if (isNaN(shopId)) {
            return res.status(400).json({
                success: false,
                message: '无效的店铺ID'
            });
        }

        const followersValue = parseInt(followers);
        if (isNaN(followersValue) || followersValue < 0) {
            return res.status(400).json({
                success: false,
                message: '粉丝量必须是非负整数'
            });
        }

        // 检查店铺是否存在
        const existingShops = await query(
            'SELECT id FROM merchant_shops WHERE id = ?',
            [shopId]
        );

        if (existingShops.length === 0) {
            return res.status(404).json({
                success: false,
                message: '店铺不存在'
            });
        }

        await query(
            'UPDATE merchant_shops SET followers_count = ?, updated_at = NOW() WHERE id = ?',
            [followersValue, shopId]
        );

        res.json({
            success: true,
            message: '粉丝数量更新成功'
        });
    } catch (error) {
        console.error('更新粉丝数量错误:', error);
        res.status(500).json({
            success: false,
            message: '更新粉丝数量失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// =====================================================
// 删除店铺（慎用，应级联删除）
// DELETE /api/admin/merchant-shops/:id
// =====================================================
router.delete('/:id', authenticateAdmin, async (req, res) => {
    try {
        const shopId = parseInt(req.params.id);

        if (isNaN(shopId)) {
            return res.status(400).json({
                success: false,
                message: '无效的店铺ID'
            });
        }

        // 获取店铺信息
        const existingShops = await query(
            'SELECT account_id FROM merchant_shops WHERE id = ?',
            [shopId]
        );

        if (existingShops.length === 0) {
            return res.status(404).json({
                success: false,
                message: '店铺不存在'
            });
        }

        const accountId = existingShops[0].account_id;

        // 删除店铺
        await query('DELETE FROM merchant_shops WHERE id = ?', [shopId]);

        res.json({
            success: true,
            message: '店铺删除成功'
        });
    } catch (error) {
        console.error('删除店铺错误:', error);
        res.status(500).json({
            success: false,
            message: '删除店铺失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// =====================================================
// 创建店铺信息（通过账户ID关联）
// POST /api/admin/merchant-shops
// =====================================================
router.post('/', authenticateAdmin, async (req, res) => {
    try {
        // 支持驼峰格式（shopName）和下划线格式（shop_name）
        const {
            account_id = null,
            accountId = null,
            shop_name = '',
            shopName = '',
            logo = null,
            description = '',
            contact_name = '',
            contactName = '',
            contact_phone = '',
            contactPhone = '',
            contact_email = '',
            contactEmail = '',
            address = null,
            rating = 0,
            status = 0,
            notice = '',
            operating_hours = [],
            operatingHours = []
        } = req.body;

        // 优先使用驼峰格式，兼容下划线格式
        const finalAccountId = accountId || account_id;
        const finalShopName = shopName || shop_name;
        const finalContactName = contactName || contact_name;
        const finalContactPhone = contactPhone || contact_phone;
        const finalContactEmail = contactEmail || contact_email;
        const finalRating = parseFloat(rating) || 0;
        const finalOperatingHours = operatingHours || operating_hours;

        console.log('创建店铺请求数据:', JSON.stringify(req.body, null, 2));
        console.log('解析后的accountId:', finalAccountId, 'shopName:', finalShopName);

        // 验证必填字段
        if (!finalAccountId) {
            return res.status(400).json({
                success: false,
                message: '请提供商户账户ID'
            });
        }

        if (!finalShopName || finalShopName.trim().length === 0) {
            return res.status(400).json({
                success: false,
                message: '请输入店铺名称'
            });
        }

        const trimmedShopName = finalShopName.trim();
        const trimmedContactName = (finalContactName || '').trim();
        const trimmedContactPhone = (finalContactPhone || '').trim();
        const trimmedContactEmail = (finalContactEmail || '').trim().toLowerCase();
        const trimmedDescription = (description || '').trim();

        // 验证店铺名称长度
        if (trimmedShopName.length > 100) {
            return res.status(400).json({
                success: false,
                message: '店铺名称不能超过100个字符'
            });
        }

        // 验证邮箱格式
        if (trimmedContactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedContactEmail)) {
            return res.status(400).json({
                success: false,
                message: '联系人邮箱格式不正确'
            });
        }

        // 验证账户是否存在
        const existingAccounts = await query(
            'SELECT id FROM merchant_accounts WHERE id = ?',
            [finalAccountId]
        );

        if (existingAccounts.length === 0) {
            return res.status(404).json({
                success: false,
                message: '商户账户不存在'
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

        // 验证Logo数据大小（限制为5MB）
        const MAX_LOGO_SIZE = 5 * 1024 * 1024;
        if (logo && logo.length > MAX_LOGO_SIZE) {
            return res.status(400).json({
                success: false,
                message: 'Logo图片数据过大，请压缩图片后重试'
            });
        }

        // 创建店铺记录
        const shopResult = await query(
            `INSERT INTO merchant_shops
             (account_id, shop_name, logo, description, contact_name, contact_phone, contact_email,
              province, province_code, city, city_code, district, district_code, address_detail,
              rating, status, notice, operating_hours,
              created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
            [
                finalAccountId, trimmedShopName, logo, trimmedDescription,
                trimmedContactName, trimmedContactPhone, trimmedContactEmail,
                province, provinceCode, city, cityCode, district, districtCode, addressDetail,
                finalRating,
                parseInt(status) || 0,
                notice ? String(notice).trim() : null,
                finalOperatingHours && finalOperatingHours.length > 0 ? JSON.stringify(finalOperatingHours) : null
            ]
        );
        const shopId = shopResult.insertId;

        res.status(201).json({
            success: true,
            message: '店铺创建成功',
            data: {
                id: shopId,
                accountId: finalAccountId,
                shopName: trimmedShopName,
                logo: logo,
                description: trimmedDescription,
                contactName: trimmedContactName,
                contactPhone: trimmedContactPhone,
                contactEmail: trimmedContactEmail
            }
        });
    } catch (error) {
        console.error('创建店铺错误:', error);
        console.error('错误代码:', error.code);
        console.error('错误详情:', error.sqlMessage || error.sql);

        // 提供更详细的错误信息
        let errorMessage = '创建店铺失败';
        let errorCode = error.code;

        if (errorCode === 'ER_BAD_FIELD_ERROR') {
            errorMessage = '数据库字段不存在: ' + (error.sqlMessage || '');
        } else if (errorCode === 'ER_DATA_TOO_LONG') {
            errorMessage = '数据长度超过数据库限制';
        } else if (errorCode === 'ER_NO_REFERENCED_ROW_2') {
            errorMessage = '关联的商户账户不存在，请检查账户ID是否正确';
        } else if (errorCode === 'ER_NO_SUCH_TABLE') {
            errorMessage = '数据库表不存在，请执行迁移脚本';
        } else if (errorCode === 'ER_DUP_ENTRY') {
            errorMessage = '该店铺名称已存在，请使用其他名称';
        }

        res.status(500).json({
            success: false,
            message: errorMessage,
            error: process.env.NODE_ENV === 'development' ? error.sqlMessage || error.message : undefined,
            debug: process.env.NODE_ENV === 'development' ? { code: errorCode } : undefined
        });
    }
});

module.exports = router;
