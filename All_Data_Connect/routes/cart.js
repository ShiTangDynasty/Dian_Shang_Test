const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { authenticateToken } = require('./auth');

// 获取购物车
router.get('/', authenticateToken, async (req, res) => {
    try {
        const cartItems = await query(
            `SELECT ci.*, p.name, p.price, p.original_price, p.images, p.stock 
             FROM cart_items ci 
             LEFT JOIN products p ON ci.product_id = p.id 
             WHERE ci.user_id = ? AND p.status = "active"`,
            [req.user.id]
        );

        res.json({
            success: true,
            data: cartItems
        });
    } catch (error) {
        console.error('获取购物车错误:', error);
        res.status(500).json({
            success: false,
            message: '获取购物车失败'
        });
    }
});

// 添加商品到购物车
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { product_id, quantity = 1, selected_specs } = req.body;
        const userId = req.user.id;

        if (!product_id) {
            return res.status(400).json({
                success: false,
                message: '请提供商品ID'
            });
        }

        // 检查商品是否存在
        const products = await query(
            'SELECT * FROM products WHERE id = ? AND status = "active"',
            [product_id]
        );

        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: '商品不存在'
            });
        }

        // 检查是否已在购物车中
        const existingItems = await query(
            'SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?',
            [userId, product_id]
        );

        if (existingItems.length > 0) {
            // 更新数量
            await query(
                'UPDATE cart_items SET quantity = quantity + ?, selected_specs = ? WHERE id = ?',
                [quantity, JSON.stringify(selected_specs || {}), existingItems[0].id]
            );
        } else {
            // 添加到购物车
            await query(
                'INSERT INTO cart_items (user_id, product_id, quantity, selected_specs) VALUES (?, ?, ?, ?)',
                [userId, product_id, quantity, JSON.stringify(selected_specs || {})]
            );
        }

        res.json({
            success: true,
            message: '已添加到购物车'
        });
    } catch (error) {
        console.error('添加购物车错误:', error);
        res.status(500).json({
            success: false,
            message: '添加购物车失败'
        });
    }
});

// 更新购物车商品数量
router.put('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { quantity } = req.body;

        if (!quantity || quantity < 1) {
            return res.status(400).json({
                success: false,
                message: '数量必须大于0'
            });
        }

        await query(
            'UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?',
            [quantity, id, req.user.id]
        );

        res.json({
            success: true,
            message: '更新成功'
        });
    } catch (error) {
        console.error('更新购物车错误:', error);
        res.status(500).json({
            success: false,
            message: '更新购物车失败'
        });
    }
});

// 删除购物车商品
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        await query(
            'DELETE FROM cart_items WHERE id = ? AND user_id = ?',
            [id, req.user.id]
        );

        res.json({
            success: true,
            message: '删除成功'
        });
    } catch (error) {
        console.error('删除购物车错误:', error);
        res.status(500).json({
            success: false,
            message: '删除购物车失败'
        });
    }
});

module.exports = router;





















