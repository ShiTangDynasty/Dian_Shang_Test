const express = require('express');
const router = express.Router();
const { query } = require('../config/database');

// ==================== 评价管理 API ====================

// 获取商品的评价列表
router.get('/product/:productId', async (req, res) => {
    try {
        const { productId } = req.params;
        const { page = 1, limit = 10, status } = req.query;

        let whereClause = 'WHERE r.product_id = ?';
        const params = [productId];

        if (status !== undefined) {
            whereClause += ' AND r.status = ?';
            params.push(parseInt(status));
        }

        const offset = (parseInt(page) - 1) * parseInt(limit);

        // 获取评价列表
        const sql = `
            SELECT
                r.*,
                u.username,
                u.avatar as user_avatar
            FROM review r
            LEFT JOIN users u ON r.user_id = u.id
            ${whereClause}
            ORDER BY r.created_at DESC
            LIMIT ? OFFSET ?
        `;
        params.push(parseInt(limit), offset);
        const reviews = await query(sql, params);

        // 获取统计信息
        const statsSql = `
            SELECT
                COUNT(*) as total_count,
                COALESCE(AVG(rating), 0) as avg_rating,
                SUM(CASE WHEN rating = 5 THEN 1 ELSE 0 END) as five_star,
                SUM(CASE WHEN rating = 4 THEN 1 ELSE 0 END) as four_star,
                SUM(CASE WHEN rating = 3 THEN 1 ELSE 0 END) as three_star,
                SUM(CASE WHEN rating = 2 THEN 1 ELSE 0 END) as two_star,
                SUM(CASE WHEN rating = 1 THEN 1 ELSE 0 END) as one_star
            FROM review r
            WHERE r.product_id = ? AND r.status = 1
        `;
        const [stats] = await query(statsSql, [productId]);

        // 获取总数
        const countParams = [productId];
        if (status !== undefined) {
            countParams.push(parseInt(status));
        }
        const countSql = `
            SELECT COUNT(*) as total
            FROM review r
            ${whereClause}
        `;
        const [countResult] = await query(countSql, countParams);

        res.json({
            success: true,
            data: {
                reviews: reviews.map(r => ({
                    ...r,
                    images: r.images ? JSON.parse(r.images) : []
                })),
                stats: {
                    total_count: stats.total_count,
                    avg_rating: parseFloat(stats.avg_rating).toFixed(1),
                    rating_distribution: {
                        5: stats.five_star,
                        4: stats.four_star,
                        3: stats.three_star,
                        2: stats.two_star,
                        1: stats.one_star
                    }
                },
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: countResult.total,
                    totalPages: Math.ceil(countResult.total / parseInt(limit))
                }
            }
        });
    } catch (error) {
        console.error('获取评价列表错误:', error);
        res.status(500).json({
            success: false,
            message: '获取评价列表失败'
        });
    }
});

// 管理员 - 获取所有评价（分页）
router.get('/admin/list', async (req, res) => {
    try {
        const { page = 1, limit = 20, product_id, status } = req.query;

        let whereClause = 'WHERE 1=1';
        const params = [];

        if (product_id) {
            whereClause += ' AND r.product_id = ?';
            params.push(parseInt(product_id));
        }

        if (status !== undefined) {
            whereClause += ' AND r.status = ?';
            params.push(parseInt(status));
        }

        const offset = (parseInt(page) - 1) * parseInt(limit);

        const sql = `
            SELECT
                r.*,
                p.name as product_name,
                u.username
            FROM review r
            LEFT JOIN products p ON r.product_id = p.id
            LEFT JOIN users u ON r.user_id = u.id
            ${whereClause}
            ORDER BY r.created_at DESC
            LIMIT ? OFFSET ?
        `;
        params.push(parseInt(limit), offset);
        const reviews = await query(sql, params);

        // 获取总数
        const countSql = `SELECT COUNT(*) as total FROM review r ${whereClause}`;
        const countParams = [...params];
        countParams.pop();
        countParams.pop();
        const [countResult] = await query(countSql, countParams);

        res.json({
            success: true,
            data: {
                reviews,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: countResult.total,
                    totalPages: Math.ceil(countResult.total / parseInt(limit))
                }
            }
        });
    } catch (error) {
        console.error('获取评价列表错误:', error);
        res.status(500).json({
            success: false,
            message: '获取评价列表失败'
        });
    }
});

// 管理员 - 回复评价
router.put('/:id/reply', async (req, res) => {
    try {
        const { id } = req.params;
        const { reply_content } = req.body;

        if (!reply_content || reply_content.trim() === '') {
            return res.status(400).json({
                success: false,
                message: '回复内容不能为空'
            });
        }

        const sql = `
            UPDATE review
            SET reply_content = ?, replied_at = NOW()
            WHERE id = ?
        `;
        await query(sql, [reply_content, id]);

        res.json({
            success: true,
            message: '回复成功'
        });
    } catch (error) {
        console.error('回复评价错误:', error);
        res.status(500).json({
            success: false,
            message: '回复评价失败'
        });
    }
});

// 管理员 - 更新评价状态（显示/隐藏）
router.put('/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (status === undefined) {
            return res.status(400).json({
                success: false,
                message: '状态参数不能为空'
            });
        }

        const sql = `UPDATE review SET status = ? WHERE id = ?`;
        await query(sql, [parseInt(status), id]);

        res.json({
            success: true,
            message: '状态更新成功'
        });
    } catch (error) {
        console.error('更新评价状态错误:', error);
        res.status(500).json({
            success: false,
            message: '更新评价状态失败'
        });
    }
});

// 管理员 - 删除评价
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const sql = `DELETE FROM review WHERE id = ?`;
        await query(sql, [id]);

        res.json({
            success: true,
            message: '评价删除成功'
        });
    } catch (error) {
        console.error('删除评价错误:', error);
        res.status(500).json({
            success: false,
            message: '删除评价失败'
        });
    }
});

// 用户 - 提交评价（订单完成后）
router.post('/', async (req, res) => {
    try {
        const { product_id, user_id, order_id, rating, content, images } = req.body;

        if (!product_id || !rating) {
            return res.status(400).json({
                success: false,
                message: '缺少必要参数'
            });
        }

        if (rating < 1 || rating > 5) {
            return res.status(400).json({
                success: false,
                message: '评分范围应为1-5'
            });
        }

        const sql = `
            INSERT INTO review (product_id, user_id, order_id, rating, content, images)
            VALUES (?, ?, ?, ?, ?, ?)
        `;
        const result = await query(sql, [
            product_id,
            user_id || null,
            order_id || null,
            rating,
            content || '',
            images ? JSON.stringify(images) : null
        ]);

        res.json({
            success: true,
            message: '评价提交成功',
            data: { id: result.insertId }
        });
    } catch (error) {
        console.error('提交评价错误:', error);
        res.status(500).json({
            success: false,
            message: '提交评价失败'
        });
    }
});

// 获取评价详情
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const sql = `
            SELECT
                r.*,
                p.name as product_name,
                u.username,
                u.avatar as user_avatar
            FROM review r
            LEFT JOIN products p ON r.product_id = p.id
            LEFT JOIN users u ON r.user_id = u.id
            WHERE r.id = ?
        `;
        const [review] = await query(sql, [id]);

        if (!review) {
            return res.status(404).json({
                success: false,
                message: '评价不存在'
            });
        }

        review.images = review.images ? JSON.parse(review.images) : [];

        res.json({
            success: true,
            data: review
        });
    } catch (error) {
        console.error('获取评价详情错误:', error);
        res.status(500).json({
            success: false,
            message: '获取评价详情失败'
        });
    }
});

module.exports = router;
