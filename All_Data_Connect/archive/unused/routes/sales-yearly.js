const express = require('express');
const router = express.Router();
const { query } = require('../config/database');

// 重建年度销量数据（从 monthly_sales 聚合）
router.post('/rebuild-yearly', async (req, res) => {
    try {
        const targetYear = parseInt(req.body.year) || new Date().getFullYear();
        const currentYear = new Date().getFullYear();
        const currentMonth = new Date().toISOString().slice(0, 7);
        const isCurrentYear = targetYear === currentYear;

        console.log(`[API] 开始重建 ${targetYear} 年年度销量数据...`);
        if (isCurrentYear) {
            console.log(`  [注意] 当前年份，仅统计到本月(${currentMonth})的数据`);
        }

        let sql, params;

        if (isCurrentYear) {
            // 当年：从 monthly_sales 表汇总到当前月份的数据
            sql = `
                INSERT INTO yearly_sales (
                    \`year\`, product_id, merchant_id, category_id,
                    total_quantity, total_amount, order_count, customer_count,
                    avg_price, max_single_amount, min_single_amount,
                    first_sale_month, last_sale_month, months_with_sales, is_current_year,
                    created_at, updated_at
                )
                SELECT
                    ? as \`year\`,
                    ms.product_id,
                    MAX(ms.merchant_id) as merchant_id,
                    MAX(ms.category_id) as category_id,
                    SUM(ms.total_quantity) as total_quantity,
                    SUM(ms.total_amount) as total_amount,
                    SUM(ms.order_count) as order_count,
                    SUM(ms.customer_count) as customer_count,
                    AVG(ms.avg_price) as avg_price,
                    MAX(ms.max_single_amount) as max_single_amount,
                    MIN(ms.min_single_amount) as min_single_amount,
                    MIN(ms.year_month) as first_sale_month,
                    MAX(ms.year_month) as last_sale_month,
                    COUNT(*) as months_with_sales,
                    1 as is_current_year,
                    NOW() as created_at,
                    NOW() as updated_at
                FROM monthly_sales ms
                WHERE ms.year_month <= ?
                GROUP BY ms.product_id
                ON DUPLICATE KEY UPDATE
                    total_quantity = VALUES(total_quantity),
                    total_amount = VALUES(total_amount),
                    order_count = VALUES(order_count),
                    customer_count = VALUES(customer_count),
                    avg_price = VALUES(avg_price),
                    max_single_amount = VALUES(max_single_amount),
                    min_single_amount = VALUES(min_single_amount),
                    first_sale_month = VALUES(first_sale_month),
                    last_sale_month = VALUES(last_sale_month),
                    months_with_sales = VALUES(months_with_sales),
                    is_current_year = VALUES(is_current_year),
                    category_id = VALUES(category_id),
                    updated_at = NOW()
            `;
            params = [targetYear, currentMonth];
        } else {
            // 历史年份：从 monthly_sales 表汇总整年数据
            sql = `
                INSERT INTO yearly_sales (
                    \`year\`, product_id, merchant_id, category_id,
                    total_quantity, total_amount, order_count, customer_count,
                    avg_price, max_single_amount, min_single_amount,
                    first_sale_month, last_sale_month, months_with_sales, is_current_year,
                    created_at, updated_at
                )
                SELECT
                    ? as \`year\`,
                    ms.product_id,
                    MAX(ms.merchant_id) as merchant_id,
                    MAX(ms.category_id) as category_id,
                    SUM(ms.total_quantity) as total_quantity,
                    SUM(ms.total_amount) as total_amount,
                    SUM(ms.order_count) as order_count,
                    SUM(ms.customer_count) as customer_count,
                    AVG(ms.avg_price) as avg_price,
                    MAX(ms.max_single_amount) as max_single_amount,
                    MIN(ms.min_single_amount) as min_single_amount,
                    MIN(ms.year_month) as first_sale_month,
                    MAX(ms.year_month) as last_sale_month,
                    COUNT(*) as months_with_sales,
                    0 as is_current_year,
                    NOW() as created_at,
                    NOW() as updated_at
                FROM monthly_sales ms
                WHERE ms.year_month LIKE CONCAT(?, '-%')
                GROUP BY ms.product_id
                ON DUPLICATE KEY UPDATE
                    total_quantity = VALUES(total_quantity),
                    total_amount = VALUES(total_amount),
                    order_count = VALUES(order_count),
                    customer_count = VALUES(customer_count),
                    avg_price = VALUES(avg_price),
                    max_single_amount = VALUES(max_single_amount),
                    min_single_amount = VALUES(min_single_amount),
                    first_sale_month = VALUES(first_sale_month),
                    last_sale_month = VALUES(last_sale_month),
                    months_with_sales = VALUES(months_with_sales),
                    is_current_year = VALUES(is_current_year),
                    category_id = VALUES(category_id),
                    updated_at = NOW()
            `;
            params = [targetYear, targetYear];
        }

        const result = await query(sql, params);
        console.log(`[API] 年度销量重建完成，影响行数: ${result.affectedRows}`);

        // 显示重建后的数据样例
        const sampleData = await query(
            'SELECT * FROM yearly_sales WHERE `year` = ? LIMIT 3',
            [targetYear]
        );
        console.log(`[API] ${targetYear} 年年度销量数据样例:`, sampleData);

        res.json({
            success: true,
            message: `年度销量(${targetYear}年)重建完成`,
            data: {
                affectedRows: result.affectedRows,
                sampleData: sampleData
            }
        });
    } catch (error) {
        console.error('重建年度销量数据错误:', error);
        res.status(500).json({
            success: false,
            message: '重建年度销量数据失败: ' + error.message
        });
    }
});

module.exports = router;
