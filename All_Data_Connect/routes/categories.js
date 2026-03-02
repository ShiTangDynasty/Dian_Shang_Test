const express = require('express');
const router = express.Router();
const { query } = require('../config/database');

// 认证中间件（管理员）
const { authenticateToken } = require('./auth');

// 获取所有分类（包含子分类，树形结构）
router.get('/', async (req, res) => {
    try {
        const categories = await query(
            'SELECT * FROM categories ORDER BY parent_id ASC, sort_order ASC, id ASC'
        );

        // 构建树形结构
        const categoryMap = {};
        const rootCategories = [];

        // 先创建所有分类的映射
        categories.forEach(category => {
            categoryMap[category.id] = {
                ...category,
                children: [],
                productCount: 0  // 预留：商品数量统计
            };
        });

        // 构建树形结构
        categories.forEach(category => {
            if (category.parent_id === null || category.parent_id === 0) {
                rootCategories.push(categoryMap[category.id]);
            } else {
                if (categoryMap[category.parent_id]) {
                    categoryMap[category.parent_id].children.push(categoryMap[category.id]);
                }
            }
        });

        res.json({
            success: true,
            data: rootCategories
        });
    } catch (error) {
        console.error('获取分类列表错误:', error);
        res.status(500).json({
            success: false,
            message: '获取分类列表失败'
        });
    }
});

// 获取分类列表（扁平结构，用于下拉选择）
router.get('/flat', async (req, res) => {
    try {
        const { parent_id, status } = req.query;

        let sql = 'SELECT * FROM categories';
        const params = [];
        const conditions = [];

        if (status !== undefined) {
            conditions.push('status = ?');
            params.push(status);
        } else {
            conditions.push('status = "active"');
        }

        if (parent_id !== undefined) {
            conditions.push('parent_id = ?');
            params.push(parent_id);
        }

        if (conditions.length > 0) {
            sql += ' WHERE ' + conditions.join(' AND ');
        }

        sql += ' ORDER BY sort_order ASC, id ASC';

        const categories = await query(sql, params);

        res.json({
            success: true,
            data: categories
        });
    } catch (error) {
        console.error('获取分类列表错误:', error);
        res.status(500).json({
            success: false,
            message: '获取分类列表失败'
        });
    }
});

// =====================================================
// 管理员专用接口（需要认证）
// =====================================================

// 获取分类列表（树形结构，管理用）
router.get('/admin/list', authenticateToken, async (req, res) => {
    try {
        const categories = await query(
            'SELECT * FROM categories ORDER BY parent_id ASC, sort_order ASC, id ASC'
        );

        // 获取商品数量统计
        const productCounts = await query(`
            SELECT category_id, COUNT(*) as count
            FROM products
            WHERE status != '已删除'
            GROUP BY category_id
        `);

        // 构建商品数量映射
        const countMap = {};
        productCounts.forEach(item => {
            countMap[item.category_id] = item.count;
        });

        // 将商品数量添加到分类数据中
        categories.forEach(cat => {
            cat.product_count = countMap[cat.id] || 0;
        });

        // 构建树形结构
        const categoryMap = {};
        const rootCategories = [];

        // 先创建所有分类的映射
        categories.forEach(category => {
            categoryMap[category.id] = {
                ...category,
                children: []
            };
        });

        // 构建树形结构
        categories.forEach(category => {
            if (category.parent_id === null || category.parent_id === 0) {
                rootCategories.push(categoryMap[category.id]);
            } else {
                if (categoryMap[category.parent_id]) {
                    categoryMap[category.parent_id].children.push(categoryMap[category.id]);
                }
            }
        });

        // 递归计算每个一级分类的商品总数（包含所有子分类的商品）
        const calculateTotalProducts = (category) => {
            let total = category.product_count || 0;
            if (category.children && category.children.length > 0) {
                category.children.forEach(child => {
                    total += calculateTotalProducts(child);
                });
            }
            return total;
        };

        // 为每个一级分类计算商品总数
        rootCategories.forEach(rootCat => {
            rootCat.product_count = calculateTotalProducts(rootCat);
        });

        res.json({
            success: true,
            data: rootCategories
        });
    } catch (error) {
        console.error('获取分类列表错误:', error);
        res.status(500).json({
            success: false,
            message: '获取分类列表失败'
        });
    }
});

// 获取单个分类详情
router.get('/admin/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        const categories = await query(
            'SELECT * FROM categories WHERE id = ?',
            [id]
        );

        if (categories.length === 0) {
            return res.status(404).json({
                success: false,
                message: '分类不存在'
            });
        }

        // 获取子分类
        const children = await query(
            'SELECT * FROM categories WHERE parent_id = ? ORDER BY sort_order ASC',
            [id]
        );

        // 获取关联商品数量
        const productCount = await query(
            'SELECT COUNT(*) as count FROM products WHERE category_id = ?',
            [id]
        );

        res.json({
            success: true,
            data: {
                ...categories[0],
                children: children,
                productCount: productCount[0].count
            }
        });
    } catch (error) {
        console.error('获取分类详情错误:', error);
        res.status(500).json({
            success: false,
            message: '获取分类详情失败'
        });
    }
});

// 创建分类
router.post('/admin', authenticateToken, async (req, res) => {
    try {
        const { name, parent_id = 0, sort_order = 0, status = 'active', icon = '📦' } = req.body;

        // 验证必填字段
        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: '请输入分类名称'
            });
        }

        // 验证父分类是否存在（如果指定了父分类）
        if (parent_id > 0) {
            const parentCategories = await query(
                'SELECT id FROM categories WHERE id = ?',
                [parent_id]
            );
            if (parentCategories.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: '指定的父分类不存在'
                });
            }
        }

        // 检查同级分类是否重名
        const existing = await query(
            'SELECT id FROM categories WHERE name = ? AND parent_id = ?',
            [name.trim(), parent_id]
        );
        if (existing.length > 0) {
            return res.status(400).json({
                success: false,
                message: '同级分类中已存在相同名称'
            });
        }

        // 插入分类记录
        const result = await query(
            `INSERT INTO categories (name, parent_id, sort_order, status, icon, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, NOW(), NOW())`,
            [name.trim(), parent_id, sort_order, status, icon]
        );

        res.status(201).json({
            success: true,
            message: '分类创建成功',
            data: {
                id: result.insertId,
                name: name.trim(),
                parent_id,
                sort_order,
                status,
                icon
            }
        });
    } catch (error) {
        console.error('创建分类错误:', error);
        res.status(500).json({
            success: false,
            message: '创建分类失败'
        });
    }
});

// 更新分类
router.put('/admin/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, parent_id, sort_order, status, icon } = req.body;

        // 验证分类是否存在
        const existingCategories = await query(
            'SELECT id, parent_id FROM categories WHERE id = ?',
            [id]
        );
        if (existingCategories.length === 0) {
            return res.status(404).json({
                success: false,
                message: '分类不存在'
            });
        }

        const currentCategory = existingCategories[0];

        // 验证名称
        if (name !== undefined) {
            if (!name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: '分类名称不能为空'
                });
            }

            // 检查同级分类是否重名（排除自身）
            const parentIdForCheck = parent_id !== undefined ? parent_id : currentCategory.parent_id;
            const existing = await query(
                'SELECT id FROM categories WHERE name = ? AND parent_id = ? AND id != ?',
                [name.trim(), parentIdForCheck, id]
            );
            if (existing.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: '同级分类中已存在相同名称'
                });
            }
        }

        // 验证父分类（避免循环引用）
        if (parent_id !== undefined && parent_id !== 0) {
            // 不能把自己设为自己的父分类
            if (parent_id === parseInt(id)) {
                return res.status(400).json({
                    success: false,
                    message: '不能将分类设置为自己的子分类'
                });
            }

            const parentCategories = await query(
                'SELECT id FROM categories WHERE id = ?',
                [parent_id]
            );
            if (parentCategories.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: '指定的父分类不存在'
                });
            }
        }

        // 构建更新语句
        const updates = [];
        const values = [];

        if (name !== undefined) {
            updates.push('name = ?');
            values.push(name.trim());
        }
        if (parent_id !== undefined) {
            updates.push('parent_id = ?');
            values.push(parent_id);
        }
        if (sort_order !== undefined) {
            updates.push('sort_order = ?');
            values.push(sort_order);
        }
        if (status !== undefined) {
            updates.push('status = ?');
            values.push(status);
        }
        if (icon !== undefined) {
            updates.push('icon = ?');
            values.push(icon);
        }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: '没有要更新的字段'
            });
        }

        updates.push('updated_at = NOW()');
        values.push(id);

        await query(
            `UPDATE categories SET ${updates.join(', ')} WHERE id = ?`,
            values
        );

        res.json({
            success: true,
            message: '分类更新成功'
        });
    } catch (error) {
        console.error('更新分类错误:', error);
        res.status(500).json({
            success: false,
            message: '更新分类失败'
        });
    }
});

// 删除分类
router.delete('/admin/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        // 验证分类是否存在
        const existingCategories = await query(
            'SELECT id FROM categories WHERE id = ?',
            [id]
        );
        if (existingCategories.length === 0) {
            return res.status(404).json({
                success: false,
                message: '分类不存在'
            });
        }

        // 检查是否有子分类
        const childCategories = await query(
            'SELECT id FROM categories WHERE parent_id = ?',
            [id]
        );
        if (childCategories.length > 0) {
            return res.status(400).json({
                success: false,
                message: '该分类下存在子分类，请先删除或移动子分类'
            });
        }

        // 检查是否有商品关联
        const products = await query(
            'SELECT id FROM products WHERE category_id = ?',
            [id]
        );
        if (products.length > 0) {
            return res.status(400).json({
                success: false,
                message: `该分类下有 ${products.length} 个商品，无法删除`
            });
        }

        // 删除分类
        await query(
            'DELETE FROM categories WHERE id = ?',
            [id]
        );

        res.json({
            success: true,
            message: '分类删除成功'
        });
    } catch (error) {
        console.error('删除分类错误:', error);
        res.status(500).json({
            success: false,
            message: '删除分类失败'
        });
    }
});

// 更新分类排序
router.post('/admin/sort', authenticateToken, async (req, res) => {
    try {
        const { orders } = req.body;

        if (!orders || !Array.isArray(orders) || orders.length === 0) {
            return res.status(400).json({
                success: false,
                message: '无效的排序数据'
            });
        }

        // 批量更新排序
        const promises = orders.map(({ id, sort_order }) => {
            return query(
                'UPDATE categories SET sort_order = ?, updated_at = NOW() WHERE id = ?',
                [sort_order, id]
            );
        });

        await Promise.all(promises);

        res.json({
            success: true,
            message: '排序更新成功'
        });
    } catch (error) {
        console.error('更新排序错误:', error);
        res.status(500).json({
            success: false,
            message: '更新排序失败'
        });
    }
});

module.exports = router;
