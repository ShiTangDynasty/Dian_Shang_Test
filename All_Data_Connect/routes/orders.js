const express = require('express');
const router = express.Router();
const { query, transaction } = require('../config/database');
const { authenticateToken } = require('./auth');

// 获取订单列表
router.get('/', authenticateToken, async (req, res) => {
    try {
        const { status, page = 1, limit = 20 } = req.query;

        let sql = `SELECT o.*, ua.name as address_name, ua.phone as address_phone, 
                   ua.province, ua.city, ua.district, ua.detail as address_detail
                   FROM orders o 
                   LEFT JOIN user_addresses ua ON o.address_id = ua.id 
                   WHERE o.user_id = ?`;
        const params = [req.user.id];

        if (status) {
            sql += ' AND o.status = ?';
            params.push(status);
        }

        sql += ' ORDER BY o.created_at DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

        const orders = await query(sql, params);

        // 批量获取订单商品，避免 N+1 查询
        const orderIds = orders.map(order => order.id);
        if (orderIds.length > 0) {
            const placeholders = orderIds.map(() => '?').join(',');
            const allItems = await query(
                `SELECT * FROM order_items WHERE order_id IN (${placeholders})`,
                orderIds
            );

            const itemsByOrderId = allItems.reduce((acc, item) => {
                if (!acc[item.order_id]) {
                    acc[item.order_id] = [];
                }
                acc[item.order_id].push(item);
                return acc;
            }, {});

            for (const order of orders) {
                order.items = itemsByOrderId[order.id] || [];
            }
        }

        res.json({
            success: true,
            data: orders
        });
    } catch (error) {
        console.error('获取订单列表错误:', error);
        res.status(500).json({
            success: false,
            message: '获取订单列表失败'
        });
    }
});

// 获取订单详情
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        const orders = await query(
            `SELECT o.*, ua.name as address_name, ua.phone as address_phone, 
             ua.province, ua.city, ua.district, ua.detail as address_detail
             FROM orders o 
             LEFT JOIN user_addresses ua ON o.address_id = ua.id 
             WHERE o.id = ? AND o.user_id = ?`,
            [id, req.user.id]
        );

        if (orders.length === 0) {
            return res.status(404).json({
                success: false,
                message: '订单不存在'
            });
        }

        const order = orders[0];
        const items = await query(
            'SELECT * FROM order_items WHERE order_id = ?',
            [id]
        );
        order.items = items;

        res.json({
            success: true,
            data: order
        });
    } catch (error) {
        console.error('获取订单详情错误:', error);
        res.status(500).json({
            success: false,
            message: '获取订单详情失败'
        });
    }
});

// 创建订单
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { address_id, cart_item_ids } = req.body;
        const userId = req.user.id;

        if (!address_id || !cart_item_ids || !Array.isArray(cart_item_ids) || cart_item_ids.length === 0) {
            return res.status(400).json({
                success: false,
                message: '请提供收货地址和购物车商品'
            });
        }

        // 使用事务创建订单
        const result = await transaction(async (connection) => {
            // 验证地址
            const [addresses] = await connection.execute(
                'SELECT * FROM user_addresses WHERE id = ? AND user_id = ?',
                [address_id, userId]
            );

            if (addresses.length === 0) {
                throw new Error('收货地址不存在');
            }

            // 获取购物车商品
            const [cartItems] = await connection.execute(
                `SELECT ci.*, p.name, p.price, p.images, p.stock 
                 FROM cart_items ci 
                 LEFT JOIN products p ON ci.product_id = p.id 
                 WHERE ci.id IN (${cart_item_ids.map(() => '?').join(',')}) AND ci.user_id = ?`,
                [...cart_item_ids, userId]
            );

            if (cartItems.length === 0) {
                throw new Error('购物车商品不存在');
            }

            // 检查库存
            for (let item of cartItems) {
                if (item.stock < item.quantity) {
                    throw new Error(`商品 ${item.name} 库存不足`);
                }
            }

            // 计算总价
            let totalPrice = 0;
            cartItems.forEach(item => {
                totalPrice += parseFloat(item.price) * item.quantity;
            });

            // 运费（满99免运费）
            const shippingFee = totalPrice >= 99 ? 0 : 10;
            totalPrice += shippingFee;

            // 生成订单号
            const orderNumber = 'ORD' + Date.now() + Math.random().toString(36).substr(2, 9).toUpperCase();

            // 创建订单
            const [orderResult] = await connection.execute(
                'INSERT INTO orders (order_number, user_id, address_id, total_price, shipping_fee, status) VALUES (?, ?, ?, ?, ?, ?)',
                [orderNumber, userId, address_id, totalPrice, shippingFee, 'pending']
            );

            const orderId = orderResult.insertId;
            const today = new Date().toISOString().split('T')[0];
            const yearMonth = today.substring(0, 7);
            const year = today.substring(0, 4);

            // 创建订单商品
            for (let item of cartItems) {
                await connection.execute(
                    'INSERT INTO order_items (order_id, product_id, product_name, product_image, price, quantity, selected_specs) VALUES (?, ?, ?, ?, ?, ?, ?)',
                    [
                        orderId,
                        item.product_id,
                        item.name,
                        item.images ? JSON.parse(item.images)[0] : null,
                        item.price,
                        item.quantity,
                        item.selected_specs || '{}'
                    ]
                );

                // 计算总金额
                const totalAmount = (parseFloat(item.price) * item.quantity).toFixed(2);

                // 更新商品库存和销量
                await connection.execute(
                    'UPDATE products SET stock = stock - ?, sales = sales + ? WHERE id = ?',
                    [item.quantity, item.quantity, item.product_id]
                );

                // 写入销量记录到 sales_record 表（用于按日期统计）
                await connection.execute(
                    'INSERT INTO sales_record (product_id, quantity, unit_price, total_amount, sale_date, order_id, timezone) VALUES (?, ?, ?, ?, ?, ?, ?)',
                    [item.product_id, item.quantity, item.price, totalAmount, today, orderId, 'UTC+8']
                );

                // 更新每日聚合表
                await connection.execute(
                    `INSERT INTO daily_sales (sale_date, product_id, total_quantity, total_amount, order_count)
                     VALUES (?, ?, ?, ?, 1)
                     ON DUPLICATE KEY UPDATE
                         total_quantity = total_quantity + VALUES(total_quantity),
                         total_amount = total_amount + VALUES(total_amount),
                         order_count = order_count + 1`,
                    [today, item.product_id, item.quantity, totalAmount]
                );

                // 更新每月聚合表
                await connection.execute(
                    `INSERT INTO monthly_sales (\`year_month\`, product_id, total_quantity, total_amount, order_count)
                     VALUES (?, ?, ?, ?, 1)
                     ON DUPLICATE KEY UPDATE
                         total_quantity = total_quantity + VALUES(total_quantity),
                         total_amount = total_amount + VALUES(total_amount),
                         order_count = order_count + 1`,
                    [yearMonth, item.product_id, item.quantity, totalAmount]
                );

                // 更新每年聚合表
                await connection.execute(
                    `INSERT INTO yearly_sales (\`year\`, product_id, total_quantity, total_amount, order_count)
                     VALUES (?, ?, ?, ?, 1)
                     ON DUPLICATE KEY UPDATE
                         total_quantity = total_quantity + VALUES(total_quantity),
                         total_amount = total_amount + VALUES(total_amount),
                         order_count = order_count + 1`,
                    [year, item.product_id, item.quantity, totalAmount]
                );
            }

            // 删除购物车商品
            await connection.execute(
                `DELETE FROM cart_items WHERE id IN (${cart_item_ids.map(() => '?').join(',')}) AND user_id = ?`,
                [...cart_item_ids, userId]
            );

            return { orderId, orderNumber, totalPrice };
        });

        res.status(201).json({
            success: true,
            message: '订单创建成功',
            data: {
                order_id: result.orderId,
                order_number: result.orderNumber,
                total_price: result.totalPrice
            }
        });
    } catch (error) {
        console.error('创建订单错误:', error);
        res.status(500).json({
            success: false,
            message: error.message || '创建订单失败'
        });
    }
});

module.exports = router;





















