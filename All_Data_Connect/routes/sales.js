const express = require('express');
const router = express.Router();
const { query, pool } = require('../config/database');
const { getUTC8DateString, getWeekStartDate, getUTC8YearMonth, getUTC8Year, getMonthStartDate } = require('../utils/date-utils');

// ==================== 销量统计 API ====================

// 获取商品销量统计（包含多时间段）- 优化版，使用预聚合表
router.get('/product/:productId', async (req, res) => {
    try {
        const { productId } = req.params;
        const { months = 12 } = req.query;

        const todayDate = getUTC8DateString();
        const currentYearMonth = getUTC8YearMonth();
        const currentYear = getUTC8Year();
        const weekStartStr = getWeekStartDate();

        // 1. 优先从预聚合表获取数据
        // 今日销量（从 daily_sales 表）
        const todayAggSql = `
            SELECT COALESCE(SUM(total_quantity), 0) as today_sales,
                   COALESCE(SUM(total_amount), 0) as today_amount
            FROM daily_sales
            WHERE product_id = ? AND sale_date = ?
        `;
        const [todayAggResult] = await query(todayAggSql, [productId, todayDate]);

        // 本周销量（从 daily_sales 表汇总）
        // 本周从周一开始，计算使用JavaScript;
        const weekAggSql = `
            SELECT COALESCE(SUM(total_quantity), 0) as week_sales,
                   COALESCE(SUM(total_amount), 0) as week_amount
            FROM daily_sales
            WHERE product_id = ? AND sale_date >= ?
        `;
        const [weekAggResult] = await query(weekAggSql, [productId, weekStartStr]);

        // 本月销量（从 monthly_sales 表）
        const monthAggSql = `
            SELECT COALESCE(SUM(total_quantity), 0) as month_sales,
                   COALESCE(SUM(total_amount), 0) as month_amount
            FROM monthly_sales
            WHERE product_id = ? AND \`year_month\` = ?
        `;
        const [monthAggResult] = await query(monthAggSql, [productId, currentYearMonth]);

        // 本年销量（从 yearly_sales 表）
        const yearAggSql = `
            SELECT COALESCE(SUM(total_quantity), 0) as year_sales,
                   COALESCE(SUM(total_amount), 0) as year_amount
            FROM yearly_sales
            WHERE product_id = ? AND \`year\` = ?
        `;
        const [yearAggResult] = await query(yearAggSql, [productId, currentYear]);

        // 总销量（从 sales_record 实时计算，确保准确性）
        const totalSql = `
            SELECT COALESCE(SUM(quantity), 0) as total_sales,
                   COALESCE(SUM(total_amount), 0) as total_amount
            FROM sales_record
            WHERE product_id = ?
        `;
        const [totalResult] = await query(totalSql, [productId]);

        // 月销量统计（从 monthly_sales 表）
        const monthlyStatsSql = `
            SELECT
                ms.\`year_month\` as month,
                ms.total_quantity as sales,
                ms.total_amount as amount
            FROM monthly_sales ms
            WHERE ms.product_id = ?
                AND ms.\`year_month\` >= DATE_FORMAT(DATE_SUB(?, INTERVAL ? MONTH), '%Y-%m')
            ORDER BY ms.\`year_month\` ASC
        `;
        const monthlyStats = await query(monthlyStatsSql, [productId, todayDate, parseInt(months)]);

        res.json({
            success: true,
            data: {
                total_sales: totalResult.total_sales || 0,
                total_amount: parseFloat(totalResult.total_amount || 0).toFixed(2),
                today: {
                    sales: todayAggResult.today_sales || 0,
                    amount: parseFloat(todayAggResult.today_amount || 0).toFixed(2),
                    date: todayDate
                },
                this_week: {
                    sales: weekAggResult.week_sales || 0,
                    amount: parseFloat(weekAggResult.week_amount || 0).toFixed(2),
                    start_date: weekStartStr,
                    end_date: todayDate
                },
                this_month: {
                    sales: monthAggResult.month_sales || 0,
                    amount: parseFloat(monthAggResult.month_amount || 0).toFixed(2),
                    year_month: currentYearMonth
                },
                this_year: {
                    sales: yearAggResult.year_sales || 0,
                    amount: parseFloat(yearAggResult.year_amount || 0).toFixed(2),
                    year: currentYear
                },
                monthly: monthlyStats || []
            }
        });
    } catch (error) {
        console.error('获取销量统计错误:', error);
        res.status(500).json({
            success: false,
            message: '获取销量统计失败'
        });
    }
});

// 批量获取商品销量（用于列表页）- 优化版，合并 SQL 减少数据库往返
router.post('/batch', async (req, res) => {
    try {
        const { productIds } = req.body;

        if (!productIds || !Array.isArray(productIds)) {
            return res.status(400).json({
                success: false,
                message: '请提供商品ID数组'
            });
        }

        const todayDate = getUTC8DateString();
        const currentYearMonth = getUTC8YearMonth();

        // 本周开始（周一）
        const weekStartStr = getWeekStartDate();

        // 本月开始
        const monthStart = getMonthStartDate();

        // 构建 IN 查询的占位符
        const placeholders = productIds.map(() => '?').join(',');

        // 优化：合并为 2 次 SQL 查询（主查询 + 月度统计）
        // 1. 获取总销量和今日/本周/本月销量（单次查询）
        const mainSql = `
            SELECT
                product_id,
                SUM(quantity) as total_sales,
                SUM(CASE WHEN sale_date = ? THEN quantity ELSE 0 END) as today_sales,
                SUM(CASE WHEN sale_date >= ? THEN quantity ELSE 0 END) as week_sales,
                SUM(CASE WHEN sale_date >= ? THEN quantity ELSE 0 END) as month_sales
            FROM sales_record
            WHERE product_id IN (${placeholders})
            GROUP BY product_id
        `;
        const mainResult = await query(mainSql, [todayDate, weekStartStr, monthStart, ...productIds]);

        // 2. 获取月度统计
        const monthlySql = `
            SELECT
                product_id,
                DATE_FORMAT(sale_date, '%Y-%m') as month,
                SUM(quantity) as sales
            FROM sales_record
            WHERE product_id IN (${placeholders}) AND sale_date >= DATE_SUB(?, INTERVAL 12 MONTH)
            GROUP BY product_id, month
            ORDER BY month ASC
        `;
        const monthlyResult = await query(monthlySql, [...productIds, todayDate]);

        // 构建返回数据
        const data = [];

        for (const productId of productIds) {
            const item = mainResult.find(r => r.product_id === productId) || {};

            // 整理月度数据
            const productMonthly = monthlyResult
                .filter(r => r.product_id === productId)
                .map(r => ({
                    month: r.month,
                    sales: parseInt(r.sales) || 0
                }));

            data.push({
                product_id: productId,
                total_sales: parseInt(item.total_sales) || 0,
                today: {
                    sales: parseInt(item.today_sales) || 0,
                    date: todayDate
                },
                this_week: {
                    sales: parseInt(item.week_sales) || 0,
                    start_date: weekStartStr,
                    end_date: todayDate
                },
                this_month: {
                    sales: parseInt(item.month_sales) || 0,
                    year_month: currentYearMonth
                },
                monthly: productMonthly
            });
        }

        res.json({
            success: true,
            data: data
        });
    } catch (error) {
        console.error('批量获取销量错误:', error);
        res.status(500).json({
            success: false,
            message: '批量获取销量失败'
        });
    }
});

// 自定义日期范围查询
router.post('/range', async (req, res) => {
    try {
        const { productIds, startDate, endDate } = req.body;

        if (!startDate || !endDate) {
            return res.status(400).json({
                success: false,
                message: '请提供开始日期和结束日期'
            });
        }

        let sql, params;

        if (productIds && Array.isArray(productIds) && productIds.length > 0) {
            // 指定商品的销量
            sql = `
                SELECT
                    product_id,
                    SUM(quantity) as sales,
                    COUNT(DISTINCT order_id) as order_count,
                    MIN(sale_date) as start_date,
                    MAX(sale_date) as end_date
                FROM sales_record
                WHERE product_id IN (?)
                    AND sale_date BETWEEN ? AND ?
                GROUP BY product_id
                ORDER BY sales DESC
            `;
            params = [productIds, startDate, endDate];
        } else {
            // 所有商品的销量
            sql = `
                SELECT
                    product_id,
                    p.name as product_name,
                    SUM(sr.quantity) as sales,
                    COUNT(DISTINCT sr.order_id) as order_count,
                    MIN(sr.sale_date) as start_date,
                    MAX(sr.sale_date) as end_date
                FROM sales_record sr
                LEFT JOIN products p ON sr.product_id = p.id
                WHERE sr.sale_date BETWEEN ? AND ?
                GROUP BY sr.product_id
                ORDER BY sales DESC
            `;
            params = [startDate, endDate];
        }

        const result = await query(sql, params);

        // 获取总计
        const totalSql = productIds && Array.isArray(productIds) && productIds.length > 0
            ? `SELECT COALESCE(SUM(quantity), 0) as total_sales, COUNT(DISTINCT order_id) as total_orders FROM sales_record WHERE product_id IN (?) AND sale_date BETWEEN ? AND ?`
            : `SELECT COALESCE(SUM(quantity), 0) as total_sales, COUNT(DISTINCT order_id) as total_orders FROM sales_record WHERE sale_date BETWEEN ? AND ?`;

        const totalParams = productIds && Array.isArray(productIds) && productIds.length > 0
            ? [productIds, startDate, endDate]
            : [startDate, endDate];
        const [totalResult] = await query(totalSql, totalParams);

        res.json({
            success: true,
            data: result,
            summary: {
                total_sales: totalResult.total_sales,
                total_orders: totalResult.total_orders,
                start_date: startDate,
                end_date: endDate
            }
        });
    } catch (error) {
        console.error('获取日期范围销量错误:', error);
        res.status(500).json({
            success: false,
            message: '获取日期范围销量失败'
        });
    }
});

// 获取单个商品的每日销售明细
router.get('/product/:productId/daily', async (req, res) => {
    try {
        const { productId } = req.params;
        const { startDate, endDate } = req.query;

        const defaultStartDate = getMonthStartDate();
        const defaultEndDate = getUTC8DateString();

        const queryStartDate = startDate || defaultStartDate;
        const queryEndDate = endDate || defaultEndDate;

        // 从 daily_sales 表获取每日销量数据
        const sql = `
            SELECT
                sale_date as date,
                COALESCE(total_quantity, 0) as sales,
                COALESCE(total_amount, 0) as revenue
            FROM daily_sales
            WHERE product_id = ?
                AND sale_date BETWEEN ? AND ?
            ORDER BY sale_date DESC
        `;

        const result = await query(sql, [productId, queryStartDate, queryEndDate]);

        // 如果没有数据或数据异常（revenue为0但sales不为0），从 sales_record 表重新计算
        const hasZeroRevenue = result.some(r => r.sales > 0 && parseFloat(r.revenue) === 0);
        if (result.length === 0 || hasZeroRevenue) {
            const fallbackSql = `
                SELECT
                    sale_date as date,
                    COALESCE(SUM(quantity), 0) as sales,
                    COALESCE(SUM(quantity * IFNULL(unit_price, 0)), 0) as revenue
                FROM sales_record
                WHERE product_id = ?
                    AND sale_date BETWEEN ? AND ?
                GROUP BY sale_date
                ORDER BY sale_date DESC
            `;
            const fallbackResult = await query(fallbackSql, [productId, queryStartDate, queryEndDate]);

            res.json({
                success: true,
                data: fallbackResult,
                start_date: queryStartDate,
                end_date: queryEndDate
            });
        } else {
            res.json({
                success: true,
                data: result,
                start_date: queryStartDate,
                end_date: queryEndDate
            });
        }
    } catch (error) {
        console.error('获取每日销售明细错误:', error);
        res.status(500).json({
            success: false,
            message: '获取每日销售明细失败: ' + error.message
        });
    }
});

// 添加销量记录（订单完成时调用）- 优化版，同步更新聚合表
router.post('/', async (req, res) => {
    const connection = await pool.getConnection();

    try {
        const { product_id, sku_id, quantity, unit_price, sale_date, order_id } = req.body;

        if (!product_id || !quantity || !sale_date) {
            connection.release();
            return res.status(400).json({
                success: false,
                message: '缺少必要参数'
            });
        }

        // 计算总金额
        const totalAmount = unit_price ? (quantity * unit_price).toFixed(2) : null;

        // 开启事务
        await connection.beginTransaction();

        // 1. 插入销售记录
        const insertSql = `
            INSERT INTO sales_record
            (product_id, sku_id, quantity, unit_price, total_amount, sale_date, order_id, timezone)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'UTC+8')
        `;
        const [insertResult] = await connection.execute(
            insertSql,
            [product_id, sku_id || null, quantity, unit_price || null, totalAmount, sale_date, order_id || null]
        );

        const yearMonth = sale_date.substring(0, 7); // YYYY-MM
        const year = sale_date.substring(0, 4); // YYYY

        // 2. 更新每日聚合表（确保实时性）
        const dailyUpsertSql = `
            INSERT INTO daily_sales (sale_date, product_id, sku_id, total_quantity, total_amount, order_count)
            VALUES (?, ?, ?, ?, ?, 1)
            ON DUPLICATE KEY UPDATE
                total_quantity = total_quantity + VALUES(total_quantity),
                total_amount = total_amount + VALUES(total_amount),
                order_count = order_count + 1
        `;
        await connection.execute(dailyUpsertSql, [sale_date, product_id, sku_id || null, quantity, totalAmount || 0]);

        // 3. 更新每月聚合表
        const monthlyUpsertSql = `
            INSERT INTO monthly_sales (\`year_month\`, product_id, sku_id, total_quantity, total_amount, order_count)
            VALUES (?, ?, ?, ?, ?, 1)
            ON DUPLICATE KEY UPDATE
                total_quantity = total_quantity + VALUES(total_quantity),
                total_amount = total_amount + VALUES(total_amount),
                order_count = order_count + 1
        `;
        await connection.execute(monthlyUpsertSql, [yearMonth, product_id, sku_id || null, quantity, totalAmount || 0]);

        // 4. 更新每年聚合表
        const yearlyUpsertSql = `
            INSERT INTO yearly_sales (\`year\`, product_id, sku_id, total_quantity, total_amount, order_count)
            VALUES (?, ?, ?, ?, ?, 1)
            ON DUPLICATE KEY UPDATE
                total_quantity = total_quantity + VALUES(total_quantity),
                total_amount = total_amount + VALUES(total_amount),
                order_count = order_count + 1
        `;
        await connection.execute(yearlyUpsertSql, [year, product_id, sku_id || null, quantity, totalAmount || 0]);

        // 提交事务
        await connection.commit();

        res.json({
            success: true,
            message: '销量记录添加成功',
            data: {
                id: insertResult.insertId,
                total_amount: totalAmount
            }
        });
    } catch (error) {
        await connection.rollback();
        console.error('添加销量记录错误:', error);
        res.status(500).json({
            success: false,
            message: '添加销量记录失败'
        });
    } finally {
        connection.release();
    }
});

// 管理员 - 获取所有商品的销量统计
router.get('/admin/stats', async (req, res) => {
    try {
        const { start_date, end_date, limit = 50 } = req.query;

        const todayDate = getUTC8DateString();

        // 本周开始（周一）
        const weekStartStr = getWeekStartDate();

        // 本月开始
        const monthStart = getMonthStartDate();
        const currentYearMonth = getUTC8YearMonth();

        let dateFilter = '';
        const params = [];

        if (start_date && end_date) {
            dateFilter = 'WHERE sale_date BETWEEN ? AND ?';
            params.push(start_date, end_date);
        } else if (start_date) {
            dateFilter = 'WHERE sale_date >= ?';
            params.push(start_date);
        } else if (end_date) {
            dateFilter = 'WHERE sale_date <= ?';
            params.push(end_date);
        }

        // 1. 获取总销量
        const totalSql = `
            SELECT COALESCE(SUM(quantity), 0) as total_sales
            FROM sales_record
            ${dateFilter ? dateFilter : ''}
        `;
        const [totalResult] = await query(totalSql, params.length > 0 ? params : []);

        // 2. 获取今日销量
        const todaySql = `
            SELECT COALESCE(SUM(quantity), 0) as sales
            FROM sales_record
            WHERE sale_date = ?
        `;
        const [todayResult] = await query(todaySql, [todayDate]);

        // 3. 获取本周销量
        const weekSql = `
            SELECT COALESCE(SUM(quantity), 0) as sales
            FROM sales_record
            WHERE sale_date >= ?
        `;
        const [weekResult] = await query(weekSql, [weekStartStr]);

        // 4. 获取本月销量
        const monthSql = `
            SELECT COALESCE(SUM(quantity), 0) as sales
            FROM sales_record
            WHERE sale_date >= ?
        `;
        const [monthResult] = await query(monthSql, [monthStart]);

        // 5. 按商品统计销量（用于列表）
        let productSqlParams = [...params];
        const productSql = `
            SELECT
                sr.product_id,
                p.name as product_name,
                SUM(sr.quantity) as total_sales,
                COUNT(DISTINCT sr.order_id) as order_count
            FROM sales_record sr
            LEFT JOIN products p ON sr.product_id = p.id
            ${dateFilter}
            GROUP BY sr.product_id
            ORDER BY total_sales DESC
            LIMIT ?
        `;
        productSqlParams.push(parseInt(limit));
        const productResult = await query(productSql, productSqlParams);

        // 构建符合前端期望的数据结构
        const statsData = {
            total_sales: parseInt(totalResult.total_sales) || 0,
            today: {
                sales: parseInt(todayResult.sales) || 0,
                date: todayDate
            },
            this_week: {
                sales: parseInt(weekResult.sales) || 0,
                start_date: weekStartStr,
                end_date: todayDate
            },
            this_month: {
                sales: parseInt(monthResult.sales) || 0,
                year_month: currentYearMonth
            }
        };

        res.json({
            success: true,
            data: statsData,  // 直接返回对象，包含 total_sales, today, this_week, this_month
            products: productResult  // 额外返回商品列表
        });
    } catch (error) {
        console.error('获取销量统计错误:', error);
        res.status(500).json({
            success: false,
            message: '获取销量统计失败'
        });
    }
});

// ==================== 多维度月度统计 API ====================

// 获取多维度月度统计
router.get('/stats/monthly', async (req, res) => {
    try {
        const { month, shop_id, category_id, product_id } = req.query;

        if (!month) {
            return res.status(400).json({
                success: false,
                message: '请提供月份参数 (month: YYYY-MM)'
            });
        }

        let sql = 'SELECT * FROM monthly_stats WHERE stats_month = ?';
        const params = [month];

        // 多维度过滤
        if (shop_id !== undefined && shop_id !== '') {
            sql += ' AND shop_id = ?';
            params.push(parseInt(shop_id));
        }

        if (category_id !== undefined && category_id !== '') {
            sql += ' AND category_id = ?';
            params.push(parseInt(category_id));
        }

        if (product_id !== undefined && product_id !== '') {
            sql += ' AND product_id = ?';
            params.push(parseInt(product_id));
        }

        sql += ' ORDER BY total_quantity DESC';

        const result = await query(sql, params);

        // 计算同比增长和环比增长
        const stats = result.reduce((acc, item) => {
            if (item.product_id && !item.category_id && !item.shop_id) {
                // 商品级别
                acc.totalProducts = (acc.totalProducts || 0) + item.total_quantity;
            }
            if (item.shop_id && !item.category_id && !item.product_id) {
                // 店铺级别
                acc.totalShops = (acc.totalShops || 0) + item.total_quantity;
            }
            return acc;
        }, {});

        res.json({
            success: true,
            data: result,
            summary: stats
        });
    } catch (error) {
        console.error('获取月度统计错误:', error);
        res.status(500).json({
            success: false,
            message: '获取月度统计失败'
        });
    }
});

// 获取同比/环比分析
router.get('/stats/trend', async (req, res) => {
    try {
        const { month, shop_id, category_id } = req.query;

        if (!month) {
            return res.status(400).json({
                success: false,
                message: '请提供月份参数 (month: YYYY-MM)'
            });
        }

        // 计算同比和环比
        const year = parseInt(month.substring(0, 4));
        const mon = parseInt(month.substring(5, 7));

        // 同比月份
        const yoyMonth = (year - 1) + '-' + month.substring(5, 7);
        // 环比月份
        let qoqYear = year;
        let qoqMon = mon - 1;
        if (qoqMon <= 0) {
            qoqMon = 12;
            qoqYear--;
        }
        const qoqMonth = qoqYear + '-' + String(qoqMon).padStart(2, '0');

        let sql = `
            SELECT
                stats_month,
                SUM(total_quantity) as total_quantity,
                SUM(total_amount) as total_amount,
                SUM(yoy_quantity) as yoy_quantity,
                SUM(yoy_amount) as yoy_amount,
                SUM(qoq_quantity) as qoq_quantity,
                SUM(qoq_amount) as qoq_amount
            FROM monthly_stats
            WHERE stats_month IN (?, ?, ?)
        `;
        const params = [month, yoyMonth, qoqMonth];

        if (shop_id !== undefined && shop_id !== '') {
            sql += ' AND shop_id = ?';
            params.push(parseInt(shop_id));
        }

        if (category_id !== undefined && category_id !== '') {
            sql += ' AND category_id = ?';
            params.push(parseInt(category_id));
        }

        sql += ' GROUP BY stats_month';

        const result = await query(sql, params);

        // 格式化返回
        const currentData = result.find(r => r.stats_month === month) || { total_quantity: 0, total_amount: 0 };
        const yoyData = result.find(r => r.stats_month === yoyMonth) || { yoy_quantity: 0, yoy_amount: 0 };
        const qoqData = result.find(r => r.stats_month === qoqMonth) || { qoq_quantity: 0, qoq_amount: 0 };

        // 计算增长率
        const calcGrowth = (current, previous) => {
            if (!previous || previous === 0) return 0;
            return ((current - previous) / previous * 100).toFixed(2);
        };

        res.json({
            success: true,
            data: {
                current: {
                    month,
                    quantity: currentData.total_quantity || 0,
                    amount: parseFloat(currentData.total_amount || 0).toFixed(2)
                },
                yoy: {
                    month: yoyMonth,
                    quantity: yoyData.yoy_quantity || 0,
                    amount: parseFloat(yoyData.yoy_amount || 0).toFixed(2),
                    growth: calcGrowth(currentData.total_quantity || 0, yoyData.yoy_quantity || 0) + '%'
                },
                qoq: {
                    month: qoqMonth,
                    quantity: qoqData.qoq_quantity || 0,
                    amount: parseFloat(qoqData.qoq_amount || 0).toFixed(2),
                    growth: calcGrowth(currentData.total_quantity || 0, qoqData.qoq_quantity || 0) + '%'
                }
            }
        });
    } catch (error) {
        console.error('获取趋势分析错误:', error);
        res.status(500).json({
            success: false,
            message: '获取趋势分析失败'
        });
    }
});

// 获取TOP排名
router.get('/stats/top', async (req, res) => {
    try {
        const { month, type = 'product', limit = 10 } = req.query;

        if (!month) {
            return res.status(400).json({
                success: false,
                message: '请提供月份参数 (month: YYYY-MM)'
            });
        }

        let sql;
        const limitNum = parseInt(limit) || 10;

        if (type === 'product') {
            // 按商品排名
            sql = `
                SELECT ms.*, p.name as product_name
                FROM monthly_stats ms
                LEFT JOIN products p ON ms.product_id = p.id
                WHERE ms.stats_month = ? AND ms.product_id IS NOT NULL
                ORDER BY ms.total_quantity DESC
                LIMIT ?
            `;
        } else if (type === 'shop') {
            // 按店铺排名
            sql = `
                SELECT ms.*, ms.shop_id,
                    (SELECT shop_name FROM merchant_shops WHERE account_id = ms.shop_id LIMIT 1) as shop_name
                FROM monthly_stats ms
                WHERE ms.stats_month = ? AND ms.shop_id IS NOT NULL AND ms.category_id IS NULL AND ms.product_id IS NULL
                ORDER BY ms.total_quantity DESC
                LIMIT ?
            `;
        } else if (type === 'category') {
            // 按分类排名
            sql = `
                SELECT ms.*, ms.category_id,
                    (SELECT name FROM categories WHERE id = ms.category_id LIMIT 1) as category_name
                FROM monthly_stats ms
                WHERE ms.stats_month = ? AND ms.category_id IS NOT NULL AND ms.shop_id IS NULL AND ms.product_id IS NULL
                ORDER BY ms.total_quantity DESC
                LIMIT ?
            `;
        } else {
            return res.status(400).json({
                success: false,
                message: '无效的排名类型 (type: product/shop/category)'
            });
        }

        const result = await query(sql, [month, limitNum]);

        res.json({
            success: true,
            data: result,
            type
        });
    } catch (error) {
        console.error('获取TOP排名错误:', error);
        res.status(500).json({
            success: false,
            message: '获取TOP排名失败'
        });
    }
});

// 重建历史销量数据
router.post('/rebuild', async (req, res) => {
    try {
        const { startDate, endDate, type = 'daily' } = req.body;

        // 动态导入 aggregator 模块
        const aggregator = require('../scheduled/sales-aggregator');

        if (type === 'daily') {
            const start = startDate || new Date(new Date().getFullYear(), new Date().getMonth() - 11, 1).toISOString().split('T')[0];
            const end = endDate || new Date().toISOString().split('T')[0];
            const result = await aggregator.rebuildHistoricalDailySales(start, end);
            res.json({
                success: true,
                message: `每日销量重建完成`,
                data: result
            });
        } else if (type === 'monthly') {
            const now = new Date();
            const start = startDate || new Date(now.getFullYear(), now.getMonth() - 11, 1).toISOString().slice(0, 7);
            const end = endDate || now.toISOString().slice(0, 7);
            const result = await aggregator.rebuildHistoricalMonthlySales(start, end);
            res.json({
                success: true,
                message: `每月销量重建完成`,
                data: result
            });
        } else if (type === 'all') {
            await aggregator.rebuildAllHistoricalData();
            res.json({
                success: true,
                message: `所有历史数据重建完成`
            });
        } else {
            res.status(400).json({
                success: false,
                message: '无效的重建类型 (type: daily/monthly/all)'
            });
        }
    } catch (error) {
        console.error('重建销量数据错误:', error);
        res.status(500).json({
            success: false,
            message: '重建销量数据失败: ' + error.message
        });
    }
});

module.exports = router;
