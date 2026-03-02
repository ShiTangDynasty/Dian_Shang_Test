/**
 * 商户数据访问层 (Merchant DAL)
 * 统一管理商户相关的数据查询逻辑
 * 遵循 DRY 原则，避免代码重复
 */

const { query } = require('../config/database');

/**
 * 商户数据访问层
 */
const merchantDAL = {
    // ==================== 账户相关 ====================

    /**
     * 根据ID获取账户信息
     * @param {number} accountId - 账户ID
     * @returns {Promise<Object|null>}
     */
    async getAccountById(accountId) {
        const accounts = await query(
            `SELECT id, username, email, avatar, status, last_login_at, created_at, updated_at
             FROM merchant_accounts WHERE id = ?`,
            [accountId]
        );
        return accounts[0] || null;
    },

    /**
     * 根据用户名或邮箱查找账户
     * @param {string} username - 用户名
     * @param {string} email - 邮箱
     * @returns {Promise<Array>}
     */
    async findAccountsByCredentials(username, email) {
        return query(
            `SELECT id, username, email, password, avatar, status, created_at, updated_at
             FROM merchant_accounts WHERE username = ? OR email = ?`,
            [username, email]
        );
    },

    /**
     * 检查用户名是否已存在
     * @param {string} username - 用户名
     * @param {number|null} excludeId - 排除的账户ID
     * @returns {Promise<boolean>}
     */
    async isUsernameExists(username, excludeId = null) {
        let sql = 'SELECT id FROM merchant_accounts WHERE username = ?';
        const params = [username];

        if (excludeId) {
            sql += ' AND id != ?';
            params.push(excludeId);
        }

        const accounts = await query(sql, params);
        return accounts.length > 0;
    },

    /**
     * 检查邮箱是否已存在
     * @param {string} email - 邮箱
     * @param {number|null} excludeId - 排除的账户ID
     * @returns {Promise<boolean>}
     */
    async isEmailExists(email, excludeId = null) {
        let sql = 'SELECT id FROM merchant_accounts WHERE email = ?';
        const params = [email];

        if (excludeId) {
            sql += ' AND id != ?';
            params.push(excludeId);
        }

        const accounts = await query(sql, params);
        return accounts.length > 0;
    },

    /**
     * 创建账户
     * @param {Object} accountData - 账户数据
     * @returns {Promise<number>} 新账户ID
     */
    async createAccount(accountData) {
        const { username, email, password, avatar = null, status = 'active' } = accountData;

        const result = await query(
            `INSERT INTO merchant_accounts (username, email, password, avatar, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, NOW(), NOW())`,
            [username, email, password, avatar, status]
        );

        return result.insertId;
    },

    /**
     * 更新账户信息
     * @param {number} accountId - 账户ID
     * @param {Object} updates - 更新字段
     * @returns {Promise<boolean>}
     */
    async updateAccount(accountId, updates) {
        const { username, email, password, avatar, status } = updates;

        const setClause = [];
        const values = [];

        if (username !== undefined) {
            setClause.push('username = ?');
            values.push(username);
        }
        if (email !== undefined) {
            setClause.push('email = ?');
            values.push(email);
        }
        if (password !== undefined) {
            setClause.push('password = ?');
            values.push(password);
        }
        if (avatar !== undefined) {
            setClause.push('avatar = ?');
            values.push(avatar);
        }
        if (status !== undefined) {
            setClause.push('status = ?');
            values.push(status);
        }

        if (setClause.length === 0) {
            return false;
        }

        setClause.push('updated_at = NOW()');
        values.push(accountId);

        await query(
            `UPDATE merchant_accounts SET ${setClause.join(', ')} WHERE id = ?`,
            values
        );

        return true;
    },

    /**
     * 删除账户
     * @param {number} accountId - 账户ID
     * @returns {Promise<boolean>}
     */
    async deleteAccount(accountId) {
        const result = await query(
            'DELETE FROM merchant_accounts WHERE id = ?',
            [accountId]
        );
        return result.affectedRows > 0;
    },

    // ==================== 店铺相关 ====================

    /**
     * 根据ID获取店铺信息
     * @param {number} shopId - 店铺ID
     * @returns {Promise<Object|null>}
     */
    async getShopById(shopId) {
        const shops = await query(
            `SELECT id, account_id, shop_name, logo, description,
                    contact_name, contact_phone, contact_email, phone,
                    province, province_code, city, city_code,
                    district, district_code, address_detail,
                    rating, followers_count, created_at, updated_at
             FROM merchant_shops WHERE id = ?`,
            [shopId]
        );
        return shops[0] || null;
    },

    /**
     * 根据账户ID获取店铺信息
     * @param {number} accountId - 账户ID
     * @returns {Promise<Object|null>}
     */
    async getShopByAccountId(accountId) {
        const shops = await query(
            `SELECT id, account_id, shop_name, logo, description,
                    contact_name, contact_phone, contact_email, phone,
                    province, province_code, city, city_code,
                    district, district_code, address_detail,
                    rating, followers_count, created_at, updated_at
             FROM merchant_shops WHERE account_id = ?`,
            [accountId]
        );
        return shops[0] || null;
    },

    /**
     * 创建店铺
     * @param {Object} shopData - 店铺数据
     * @returns {Promise<number>} 新店铺ID
     */
    async createShop(shopData) {
        const {
            account_id,
            shop_name,
            contact_name = null,
            contact_phone = null,
            contact_email = null,
            phone = null,
            province = null,
            province_code = null,
            city = null,
            city_code = null,
            district = null,
            district_code = null,
            address_detail = null
        } = shopData;

        const result = await query(
            `INSERT INTO merchant_shops
             (account_id, shop_name, contact_name, contact_phone, contact_email, phone,
              province, province_code, city, city_code, district, district_code, address_detail,
              created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
            [
                account_id, shop_name, contact_name, contact_phone, contact_email, phone,
                province, province_code, city, city_code, district, district_code, address_detail
            ]
        );

        return result.insertId;
    },

    /**
     * 更新店铺信息
     * @param {number} accountId - 账户ID
     * @param {Object} updates - 更新字段
     * @returns {Promise<boolean>}
     */
    async updateShop(accountId, updates) {
        const setClause = [];
        const values = [];

        const allowedFields = [
            'shop_name', 'logo', 'description', 'contact_name', 'contact_phone',
            'contact_email', 'phone', 'province', 'province_code', 'city',
            'city_code', 'district', 'district_code', 'address_detail',
            'rating', 'followers_count'
        ];

        for (const field of allowedFields) {
            if (updates[field] !== undefined) {
                setClause.push(`${field} = ?`);
                values.push(updates[field]);
            }
        }

        if (setClause.length === 0) {
            return false;
        }

        setClause.push('updated_at = NOW()');
        values.push(accountId);

        await query(
            `UPDATE merchant_shops SET ${setClause.join(', ')} WHERE account_id = ?`,
            values
        );

        return true;
    },

    /**
     * 删除店铺
     * @param {number} accountId - 账户ID
     * @returns {Promise<boolean>}
     */
    async deleteShop(accountId) {
        const result = await query(
            'DELETE FROM merchant_shops WHERE account_id = ?',
            [accountId]
        );
        return result.affectedRows > 0;
    },

    // ==================== 联立查询 ====================

    /**
     * 获取完整商户信息（账户+店铺）
     * @param {number} accountId - 账户ID
     * @returns {Promise<Object|null>}
     */
    async getFullMerchant(accountId) {
        const accounts = await query(
            `SELECT a.id, a.username, a.email, a.avatar, a.status,
                    a.last_login_at, a.created_at, a.updated_at
             FROM merchant_accounts a WHERE a.id = ?`,
            [accountId]
        );

        if (accounts.length === 0) {
            return null;
        }

        const shops = await query(
            `SELECT id, shop_name, logo, description,
                    contact_name, contact_phone, contact_email, phone,
                    province, province_code, city, city_code,
                    district, district_code, address_detail,
                    rating, followers_count, created_at, updated_at
             FROM merchant_shops WHERE account_id = ?`,
            [accountId]
        );

        return {
            account: accounts[0],
            shop: shops[0] || null
        };
    },

    /**
     * 获取商户列表（分页、搜索）
     * @param {Object} options - 查询选项
     * @returns {Promise<Object>} { merchants, pagination }
     */
    async getMerchantList(options = {}) {
        const {
            page = 1,
            limit = 10,
            search = '',
            status = ''
        } = options;

        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);
        const offset = (pageNum - 1) * limitNum;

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

        // 获取列表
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

        return {
            merchants,
            pagination: {
                page: pageNum,
                limit: limitNum,
                total,
                totalPages: Math.ceil(total / limitNum)
            }
        };
    }
};

module.exports = merchantDAL;
