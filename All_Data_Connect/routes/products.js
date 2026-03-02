const express = require('express');
const router = express.Router();
const { query, pool } = require('../config/database');

// JWT 认证中间件
const { authenticateToken } = require('./auth');

function parseJsonField(value, fallback) {
    if (value === null || value === undefined || value === '') {
        return fallback;
    }
    if (typeof value !== 'string') {
        return value;
    }
    try {
        return JSON.parse(value);
    } catch (e) {
        return fallback;
    }
}

// ==================== 用户端 API（无需认证） ====================

// 获取商品列表（用户端）
router.get('/', async (req, res) => {
    try {
        const {
            page = 1,
            limit = 20,
            category_id,
            keyword,
            min_price,
            max_price,
            sort_by = 'created_at',
            order = 'DESC'
        } = req.query;

        let sql = 'SELECT * FROM products WHERE status = "active"';
        const params = [];

        // 分类筛选
        if (category_id) {
            sql += ' AND category_id = ?';
            params.push(category_id);
        }

        // 关键词搜索
        if (keyword) {
            sql += ' AND (name LIKE ? OR subtitle LIKE ? OR description LIKE ?)';
            const keywordPattern = `%${keyword}%`;
            params.push(keywordPattern, keywordPattern, keywordPattern);
        }

        // 价格筛选
        if (min_price) {
            sql += ' AND price >= ?';
            params.push(min_price);
        }
        if (max_price) {
            sql += ' AND price <= ?';
            params.push(max_price);
        }

        // 排序
        const allowedSortFields = ['created_at', 'price', 'sales', 'rating'];
        const sortField = allowedSortFields.includes(sort_by) ? sort_by : 'created_at';
        const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
        sql += ` ORDER BY ${sortField} ${sortOrder}`;

        // 分页
        const offset = (parseInt(page) - 1) * parseInt(limit);
        sql += ' LIMIT ? OFFSET ?';
        params.push(parseInt(limit), offset);

        const products = await query(sql, params);

        // 获取总数
        let countSql = 'SELECT COUNT(*) as total FROM products WHERE status = "active"';
        const countParams = [];
        if (category_id) {
            countSql += ' AND category_id = ?';
            countParams.push(category_id);
        }
        if (keyword) {
            countSql += ' AND (name LIKE ? OR subtitle LIKE ? OR description LIKE ?)';
            const keywordPattern = `%${keyword}%`;
            countParams.push(keywordPattern, keywordPattern, keywordPattern);
        }
        if (min_price) {
            countSql += ' AND price >= ?';
            countParams.push(min_price);
        }
        if (max_price) {
            countSql += ' AND price <= ?';
            countParams.push(max_price);
        }

        const [countResult] = await query(countSql, countParams);
        const total = countResult.total;

        res.json({
            success: true,
            data: {
                products,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    totalPages: Math.ceil(total / parseInt(limit))
                }
            }
        });
    } catch (error) {
        console.error('获取商品列表错误:', error);
        res.status(500).json({
            success: false,
            message: '获取商品列表失败'
        });
    }
});

// 获取商品详情（用户端）
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const products = await query(
            'SELECT * FROM products WHERE id = ? AND status = "active"',
            [id]
        );

        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: '商品不存在'
            });
        }

        // 获取商品评价
        const reviews = await query(
            `SELECT pr.*, u.username as user_name
             FROM product_reviews pr
             LEFT JOIN users u ON pr.user_id = u.id
             WHERE pr.product_id = ?
             ORDER BY pr.created_at DESC
             LIMIT 10`,
            [id]
        );

        const product = products[0];
        product.reviews = reviews;

        res.json({
            success: true,
            data: product
        });
    } catch (error) {
        console.error('获取商品详情错误:', error);
        res.status(500).json({
            success: false,
            message: '获取商品详情失败'
        });
    }
});

// ==================== 管理员端 API（需要认证） ====================

// 获取商品列表（管理员端 - 包含所有状态）
router.get('/admin/list', authenticateToken, async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            search = '',
            merchant_id,
            category,
            status = ''
        } = req.query;

        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);
        const offset = (pageNum - 1) * limitNum;

        // 构建查询条件
        let whereConditions = ['p.merchant_id = a.id'];
        let queryParams = [];

        // 关键词搜索
        if (search) {
            whereConditions.push('(p.name LIKE ? OR p.subtitle LIKE ?)');
            const searchPattern = `%${search}%`;
            queryParams.push(searchPattern, searchPattern);
        }

        // 商户筛选
        if (merchant_id) {
            whereConditions.push('p.merchant_id = ?');
            queryParams.push(merchant_id);
        }

        // 分类筛选
        if (category) {
            // 先检查选中的分类是否是一级分类
            const categoryInfo = await query(
                'SELECT id, parent_id FROM categories WHERE id = ?',
                [category]
            );

            if (categoryInfo.length > 0) {
                const cat = categoryInfo[0];
                // 如果是一级分类（parent_id = 0 或 null），查询所有子分类的商品
                if (cat.parent_id === 0 || cat.parent_id === null) {
                    // 获取所有子分类ID
                    const subCategories = await query(
                        'SELECT id FROM categories WHERE parent_id = ?',
                        [category]
                    );
                    const subCategoryIds = subCategories.map(sc => sc.id);

                    if (subCategoryIds.length > 0) {
                        // 包含一级分类本身和所有子分类
                        const allCategoryIds = [parseInt(category), ...subCategoryIds];
                        const placeholders = allCategoryIds.map(() => '?').join(',');
                        whereConditions.push(`p.category_id IN (${placeholders})`);
                        queryParams.push(...allCategoryIds);
                    } else {
                        // 一级分类没有子分类，只查询该分类（但商品表不会有一级分类ID）
                        whereConditions.push('p.category_id = ?');
                        queryParams.push(category);
                    }
                } else {
                    // 是子分类，直接按子分类ID查询
                    whereConditions.push('p.category_id = ?');
                    queryParams.push(category);
                }
            } else {
                // 分类不存在，直接按ID查询
                whereConditions.push('p.category_id = ?');
                queryParams.push(category);
            }
        }

        // 状态筛选
        if (status) {
            whereConditions.push('p.status = ?');
            queryParams.push(status);
        }

        const whereClause = whereConditions.length > 0
            ? `WHERE ${whereConditions.join(' AND ')}`
            : '';

        // 获取总数
        const countQuery = `
            SELECT COUNT(*) as total
            FROM products p
            JOIN merchant_accounts a ON p.merchant_id = a.id
            ${whereClause}
        `;
        const [countResult] = await query(countQuery, queryParams);
        const total = countResult.total;

        // 获取商品列表
        const productsQuery = `
            SELECT p.*, a.username as merchant_username,
                   c.name as category_name,
                   CASE WHEN c.parent_id IS NULL OR c.parent_id = 0 THEN c.name
                        ELSE pc.name END as parent_category_name
            FROM products p
            JOIN merchant_accounts a ON p.merchant_id = a.id
            LEFT JOIN categories c ON p.category_id = c.id
            LEFT JOIN categories pc ON c.parent_id = pc.id OR (c.parent_id IS NULL AND c.id = pc.id)
            ${whereClause}
            ORDER BY p.created_at DESC
            LIMIT ? OFFSET ?
        `;
        const products = await query(productsQuery, [...queryParams, limitNum, offset]);

        res.json({
            success: true,
            data: {
                products,
                pagination: {
                    page: pageNum,
                    limit: limitNum,
                    total,
                    totalPages: Math.ceil(total / limitNum)
                }
            }
        });
    } catch (error) {
        console.error('获取管理员商品列表错误:', error);
        res.status(500).json({
            success: false,
            message: '获取商品列表失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 获取单个商品详情（管理员端）
router.get('/admin/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        const products = await query(
            `SELECT p.*, a.username as merchant_username
             FROM products p
             JOIN merchant_accounts a ON p.merchant_id = a.id
             WHERE p.id = ?`,
            [id]
        );

        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: '商品不存在'
            });
        }

        const product = products[0];

        // 获取SKU列表
        const skus = await query(
            'SELECT * FROM product_skus WHERE product_id = ? ORDER BY id ASC',
            [id]
        );

        // 解析JSON字段
        product.images = parseJsonField(product.images, []);
        product.detail_images = parseJsonField(product.detail_images, []);
        product.specs = parseJsonField(product.specs, []);

        // 处理SKU数据
        if (skus && skus.length > 0) {
            product.skus = skus.map(sku => ({
                ...sku,
                sku_specs: parseJsonField(sku.sku_specs, {})
            }));
        } else {
            product.skus = [];
        }

        res.json({
            success: true,
            data: product
        });
    } catch (error) {
        console.error('获取商品详情错误:', error);
        res.status(500).json({
            success: false,
            message: '获取商品详情失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 创建商品（管理员端）
router.post('/admin', authenticateToken, async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const {
            merchant_id,
            name,
            subtitle,
            description,
            category_id,
            price,
            original_price,
            stock,
            images,
            specs,
            brand,
            origin,
            barcode,
            weight,
            volume,
            detail_images,
            express_template,
            if_free_shipping,
            status = '在售',
            skus = []
        } = req.body;

        // 验证必填字段
        if (!merchant_id) {
            return res.status(400).json({
                success: false,
                message: '请选择所属商户'
            });
        }

        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: '请输入商品名称'
            });
        }

        if (!category_id) {
            return res.status(400).json({
                success: false,
                message: '请选择商品分类'
            });
        }

        if (price === undefined || price === null) {
            return res.status(400).json({
                success: false,
                message: '请输入商品价格'
            });
        }

        // 验证商户是否存在
        const merchants = await query(
            'SELECT id FROM merchant_accounts WHERE id = ?',
            [merchant_id]
        );

        if (merchants.length === 0) {
            return res.status(400).json({
                success: false,
                message: '商户不存在'
            });
        }

        // 处理图片数组
        const imagesJson = images && Array.isArray(images)
            ? JSON.stringify(images)
            : (images ? JSON.stringify([images]) : null);

        // 处理规格
        const specsJson = specs && Array.isArray(specs)
            ? JSON.stringify(specs)
            : null;

        // 处理详情图片
        const detailImagesJson = detail_images && Array.isArray(detail_images)
            ? JSON.stringify(detail_images)
            : (detail_images ? JSON.stringify([detail_images]) : null);

        // 开启事务
        await connection.beginTransaction();

        // 插入商品记录
        const [result] = await connection.query(
            `INSERT INTO products
             (merchant_id, name, subtitle, description, category_id, price, original_price,
              stock, images, specs, brand, origin, barcode, weight, volume, detail_images,
              express_template, if_free_shipping, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
            [
                merchant_id,
                name.trim(),
                subtitle ? subtitle.trim() : null,
                description ? description.trim() : null,
                category_id,
                parseFloat(price),
                original_price ? parseFloat(original_price) : null,
                parseInt(stock || 0),
                imagesJson,
                specsJson,
                brand || null,
                origin || null,
                barcode || null,
                weight ? parseFloat(weight) : null,
                volume ? parseFloat(volume) : null,
                detailImagesJson,
                express_template || null,
                if_free_shipping ? 1 : 0,
                status
            ]
        );

        const productId = result.insertId;

        // 如果有SKU数据，批量插入SKU
        if (skus && skus.length > 0) {
            const skuValues = skus.map(sku => [
                productId,
                sku.sku_name || null,
                sku.sku_specs ? JSON.stringify(sku.sku_specs) : null,
                parseFloat(sku.price || price),
                sku.original_price ? parseFloat(sku.original_price) : null,
                parseInt(sku.stock || 0),
                sku.barcode || null,
                sku.sku_image || null,
                sku.status || '在售'
            ]);

            const placeholders = skuValues.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
            const flatValues = skuValues.flat();

            await connection.query(
                `INSERT INTO product_skus
                 (product_id, sku_name, sku_specs, price, original_price, stock, barcode, sku_image, status)
                 VALUES ${placeholders}`,
                flatValues
            );
        }

        // 提交事务
        await connection.commit();

        res.status(201).json({
            success: true,
            message: '商品创建成功',
            data: {
                id: productId,
                merchant_id,
                name: name.trim(),
                category_id,
                price: parseFloat(price),
                stock: parseInt(stock || 0),
                status
            }
        });
    } catch (error) {
        await connection.rollback();
        console.error('创建商品错误:', error);
        res.status(500).json({
            success: false,
            message: '创建商品失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    } finally {
        connection.release();
    }
});

// 更新商品（管理员端）
router.put('/admin/:id', authenticateToken, async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const { id } = req.params;
        const {
            merchant_id,
            name,
            subtitle,
            description,
            category_id,
            price,
            original_price,
            stock,
            images,
            specs,
            brand,
            origin,
            barcode,
            weight,
            volume,
            detail_images,
            express_template,
            if_free_shipping,
            status,
            skus = []
        } = req.body;

        // 验证商品是否存在
        const existingProducts = await query(
            'SELECT id FROM products WHERE id = ?',
            [id]
        );

        if (existingProducts.length === 0) {
            return res.status(404).json({
                success: false,
                message: '商品不存在'
            });
        }

        // 构建更新字段
        const updates = [];
        const values = [];

        if (merchant_id !== undefined) {
            updates.push('merchant_id = ?');
            values.push(merchant_id);
        }

        if (name !== undefined) {
            if (!name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: '商品名称不能为空'
                });
            }
            updates.push('name = ?');
            values.push(name.trim());
        }

        if (subtitle !== undefined) {
            updates.push('subtitle = ?');
            values.push(subtitle ? subtitle.trim() : null);
        }

        if (description !== undefined) {
            updates.push('description = ?');
            values.push(description ? description.trim() : null);
        }

        if (category_id !== undefined) {
            updates.push('category_id = ?');
            values.push(category_id);
        }

        if (price !== undefined) {
            updates.push('price = ?');
            values.push(parseFloat(price));
        }

        if (original_price !== undefined) {
            updates.push('original_price = ?');
            values.push(original_price ? parseFloat(original_price) : null);
        }

        if (stock !== undefined) {
            updates.push('stock = ?');
            values.push(parseInt(stock));
        }

        if (images !== undefined) {
            const imagesJson = Array.isArray(images)
                ? JSON.stringify(images)
                : (images ? JSON.stringify([images]) : null);
            updates.push('images = ?');
            values.push(imagesJson);
        }

        if (specs !== undefined) {
            const specsJson = Array.isArray(specs)
                ? JSON.stringify(specs)
                : null;
            updates.push('specs = ?');
            values.push(specsJson);
        }

        // 新增字段处理
        if (brand !== undefined) {
            updates.push('brand = ?');
            values.push(brand || null);
        }

        if (origin !== undefined) {
            updates.push('origin = ?');
            values.push(origin || null);
        }

        if (barcode !== undefined) {
            updates.push('barcode = ?');
            values.push(barcode || null);
        }

        if (weight !== undefined) {
            updates.push('weight = ?');
            values.push(weight ? parseFloat(weight) : null);
        }

        if (volume !== undefined) {
            updates.push('volume = ?');
            values.push(volume ? parseFloat(volume) : null);
        }

        if (detail_images !== undefined) {
            const detailImagesJson = Array.isArray(detail_images)
                ? JSON.stringify(detail_images)
                : (detail_images ? JSON.stringify([detail_images]) : null);
            updates.push('detail_images = ?');
            values.push(detailImagesJson);
        }

        if (express_template !== undefined) {
            updates.push('express_template = ?');
            values.push(express_template || null);
        }

        if (if_free_shipping !== undefined) {
            updates.push('if_free_shipping = ?');
            values.push(if_free_shipping ? 1 : 0);
        }

        if (status !== undefined) {
            const validStatuses = ['在售', '下架', '售罄'];
            if (!validStatuses.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: '无效的商品状态'
                });
            }
            updates.push('status = ?');
            values.push(status);
        }

        if (updates.length === 0 && skus.length === 0) {
            return res.status(400).json({
                success: false,
                message: '没有要更新的字段'
            });
        }

        // 开启事务
        await connection.beginTransaction();

        // 更新商品基本信息
        if (updates.length > 0) {
            updates.push('updated_at = NOW()');
            values.push(id);

            await connection.query(
                `UPDATE products SET ${updates.join(', ')} WHERE id = ?`,
                values
            );
        }

        // 处理SKU更新
        if (skus && skus.length > 0) {
            // 删除现有SKU
            await connection.query('DELETE FROM product_skus WHERE product_id = ?', [id]);

            // 批量插入新SKU
            const skuValues = skus.map(sku => [
                id,
                sku.sku_name || null,
                sku.sku_specs ? JSON.stringify(sku.sku_specs) : null,
                parseFloat(sku.price || price),
                sku.original_price ? parseFloat(sku.original_price) : null,
                parseInt(sku.stock || 0),
                sku.barcode || null,
                sku.sku_image || null,
                sku.status || '在售'
            ]);

            if (skuValues.length > 0) {
                await connection.query(
                    `INSERT INTO product_skus
                     (product_id, sku_name, sku_specs, price, original_price, stock, barcode, sku_image, status)
                     VALUES ?`,
                    [skuValues]
                );
            }
        }

        await connection.commit();

        res.json({
            success: true,
            message: '商品更新成功'
        });
    } catch (error) {
        await connection.rollback();
        console.error('更新商品错误:', error);
        res.status(500).json({
            success: false,
            message: '更新商品失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    } finally {
        connection.release();
    }
});

// 更新商品状态（管理员端）
router.put('/admin/:id/status', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const validStatuses = ['在售', '下架', '售罄'];
        if (!status || !validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: '无效的商品状态'
            });
        }

        // 验证商品是否存在
        const existingProducts = await query(
            'SELECT id FROM products WHERE id = ?',
            [id]
        );

        if (existingProducts.length === 0) {
            return res.status(404).json({
                success: false,
                message: '商品不存在'
            });
        }

        await query(
            'UPDATE products SET status = ?, updated_at = NOW() WHERE id = ?',
            [status, id]
        );

        res.json({
            success: true,
            message: '商品状态更新成功'
        });
    } catch (error) {
        console.error('更新商品状态错误:', error);
        res.status(500).json({
            success: false,
            message: '更新商品状态失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 删除商品（管理员端）
router.delete('/admin/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        // 验证商品是否存在
        const existingProducts = await query(
            'SELECT id FROM products WHERE id = ?',
            [id]
        );

        if (existingProducts.length === 0) {
            return res.status(404).json({
                success: false,
                message: '商品不存在'
            });
        }

        // 删除商品（物理删除）
        await query('DELETE FROM products WHERE id = ?', [id]);

        res.json({
            success: true,
            message: '商品删除成功'
        });
    } catch (error) {
        console.error('删除商品错误:', error);
        res.status(500).json({
            success: false,
            message: '删除商品失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// ==================== SKU管理API ====================

// 获取商品的SKU列表
router.get('/admin/skus/:productId', authenticateToken, async (req, res) => {
    try {
        const { productId } = req.params;

        const skus = await query(
            'SELECT * FROM product_skus WHERE product_id = ? ORDER BY id ASC',
            [productId]
        );

        // 解析JSON字段
        const parsedSkus = skus.map(sku => ({
            ...sku,
            sku_specs: parseJsonField(sku.sku_specs, {})
        }));

        res.json({
            success: true,
            data: parsedSkus
        });
    } catch (error) {
        console.error('获取SKU列表错误:', error);
        res.status(500).json({
            success: false,
            message: '获取SKU列表失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 创建SKU
router.post('/admin/skus', authenticateToken, async (req, res) => {
    try {
        const {
            product_id,
            sku_name,
            sku_specs,
            price,
            original_price,
            stock,
            barcode,
            sku_image,
            status = '在售'
        } = req.body;

        if (!product_id) {
            return res.status(400).json({
                success: false,
                message: '请指定商品ID'
            });
        }

        if (price === undefined || price === null) {
            return res.status(400).json({
                success: false,
                message: '请输入SKU价格'
            });
        }

        const skuSpecsJson = sku_specs ? JSON.stringify(sku_specs) : null;

        const result = await query(
            `INSERT INTO product_skus
             (product_id, sku_name, sku_specs, price, original_price, stock, barcode, sku_image, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
            [
                product_id,
                sku_name || null,
                skuSpecsJson,
                parseFloat(price),
                original_price ? parseFloat(original_price) : null,
                parseInt(stock || 0),
                barcode || null,
                sku_image || null,
                status
            ]
        );

        res.status(201).json({
            success: true,
            message: 'SKU创建成功',
            data: {
                id: result.insertId,
                product_id,
                sku_name,
                price: parseFloat(price)
            }
        });
    } catch (error) {
        console.error('创建SKU错误:', error);
        res.status(500).json({
            success: false,
            message: '创建SKU失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 更新SKU
router.put('/admin/skus/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const {
            sku_name,
            sku_specs,
            price,
            original_price,
            stock,
            barcode,
            sku_image,
            status
        } = req.body;

        // 构建更新语句
        const updates = [];
        const values = [];

        if (sku_name !== undefined) {
            updates.push('sku_name = ?');
            values.push(sku_name);
        }
        if (sku_specs !== undefined) {
            updates.push('sku_specs = ?');
            values.push(JSON.stringify(sku_specs));
        }
        if (price !== undefined) {
            updates.push('price = ?');
            values.push(parseFloat(price));
        }
        if (original_price !== undefined) {
            updates.push('original_price = ?');
            values.push(original_price ? parseFloat(original_price) : null);
        }
        if (stock !== undefined) {
            updates.push('stock = ?');
            values.push(parseInt(stock));
        }
        if (barcode !== undefined) {
            updates.push('barcode = ?');
            values.push(barcode);
        }
        if (sku_image !== undefined) {
            updates.push('sku_image = ?');
            values.push(sku_image);
        }
        if (status !== undefined) {
            updates.push('status = ?');
            values.push(status);
        }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: '没有要更新的字段'
            });
        }

        values.push(id);

        await query(
            `UPDATE product_skus SET ${updates.join(', ')}, updated_at = NOW() WHERE id = ?`,
            values
        );

        res.json({
            success: true,
            message: 'SKU更新成功'
        });
    } catch (error) {
        console.error('更新SKU错误:', error);
        res.status(500).json({
            success: false,
            message: '更新SKU失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 删除SKU
router.delete('/admin/skus/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        await query('DELETE FROM product_skus WHERE id = ?', [id]);

        res.json({
            success: true,
            message: 'SKU删除成功'
        });
    } catch (error) {
        console.error('删除SKU错误:', error);
        res.status(500).json({
            success: false,
            message: '删除SKU失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});


// 获取SKU库列表（所有已有SKU，可作为模板）
router.get('/admin/skus/library', authenticateToken, async (req, res) => {
    try {
        const { keyword, page = 1, limit = 50 } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);

        let sql = `
            SELECT
                ps.id,
                ps.product_id,
                ps.sku_name,
                ps.sku_specs,
                ps.price,
                ps.original_price,
                ps.stock,
                ps.barcode,
                ps.sku_image,
                ps.status,
                p.name as product_name
            FROM product_skus ps
            JOIN products p ON ps.product_id = p.id
            WHERE ps.status = '在售'
        `;
        const params = [];

        if (keyword) {
            sql += ` AND (ps.sku_name LIKE ? OR p.name LIKE ? OR ps.barcode LIKE ?)`;
            const likeKeyword = `%${keyword}%`;
            params.push(likeKeyword, likeKeyword, likeKeyword);
        }

        sql += ` ORDER BY ps.id DESC LIMIT ? OFFSET ?`;
        params.push(parseInt(limit), offset);

        const skus = await query(sql, params);

        // 解析JSON字段
        const parsedSkus = skus.map(sku => ({
            ...sku,
            sku_specs: parseJsonField(sku.sku_specs, {})
        }));

        // 获取总数
        let countSql = `
            SELECT COUNT(*) as total
            FROM product_skus ps
            JOIN products p ON ps.product_id = p.id
            WHERE ps.status = '在售'
        `;
        const countParams = [];
        if (keyword) {
            countSql += ` AND (ps.sku_name LIKE ? OR p.name LIKE ? OR ps.barcode LIKE ?)`;
            const likeKeyword = `%${keyword}%`;
            countParams.push(likeKeyword, likeKeyword, likeKeyword);
        }
        const countResult = await query(countSql, countParams);
        const total = countResult[0].total;

        res.json({
            success: true,
            data: {
                list: parsedSkus,
                total: total,
                page: parseInt(page),
                limit: parseInt(limit)
            }
        });
    } catch (error) {
        console.error('获取SKU库列表错误:', error);
        res.status(500).json({
            success: false,
            message: '获取SKU库列表失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

module.exports = router;





















