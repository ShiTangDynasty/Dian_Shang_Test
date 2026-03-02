/**
 * 多维度月度销售统计聚合任务
 * 基于 sales_record 表进行多维度聚合
 * 支持按商品、店铺、分类等维度统计
 */

const mysql = require('mysql2');
require('dotenv').config();

const connection = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'shopping_website_one'
});

// 核心SQL：多维度月度统计聚合
// 1. 按商品维度
const aggregateByProduct = `
    INSERT INTO monthly_stats (
        stats_month, shop_id, category_id, product_id, order_status,
        total_quantity, total_amount, order_count,
        net_quantity, net_amount
    )
    SELECT
        DATE_FORMAT(sr.sale_date, '%Y-%m') as stats_month,
        p.merchant_id as shop_id,
        p.category_id,
        sr.product_id,
        'completed' as order_status,

        SUM(sr.quantity) as total_quantity,
        COALESCE(SUM(sr.total_amount), 0) as total_amount,
        COUNT(DISTINCT sr.order_id) as order_count,

        SUM(sr.quantity) as net_quantity,
        COALESCE(SUM(sr.total_amount), 0) as net_amount
    FROM sales_record sr
    JOIN products p ON sr.product_id = p.id
    WHERE DATE_FORMAT(sr.sale_date, '%Y-%m') = ?
    GROUP BY stats_month, shop_id, category_id, sr.product_id
    ON DUPLICATE KEY UPDATE
        total_quantity = VALUES(total_quantity),
        total_amount = VALUES(total_amount),
        order_count = VALUES(order_count),
        net_quantity = VALUES(net_quantity),
        net_amount = VALUES(net_amount)
`;

// 2. 按店铺维度汇总
const aggregateByShop = `
    INSERT INTO monthly_stats (
        stats_month, shop_id, category_id, product_id, order_status,
        total_quantity, total_amount, order_count,
        net_quantity, net_amount
    )
    SELECT
        DATE_FORMAT(sr.sale_date, '%Y-%m') as stats_month,
        p.merchant_id as shop_id,
        NULL as category_id,
        NULL as product_id,
        'completed' as order_status,

        SUM(sr.quantity) as total_quantity,
        COALESCE(SUM(sr.total_amount), 0) as total_amount,
        COUNT(DISTINCT sr.order_id) as order_count,

        SUM(sr.quantity) as net_quantity,
        COALESCE(SUM(sr.total_amount), 0) as net_amount
    FROM sales_record sr
    JOIN products p ON sr.product_id = p.id
    WHERE DATE_FORMAT(sr.sale_date, '%Y-%m') = ?
    GROUP BY stats_month, shop_id
    ON DUPLICATE KEY UPDATE
        total_quantity = VALUES(total_quantity),
        total_amount = VALUES(total_amount),
        order_count = VALUES(order_count),
        net_quantity = VALUES(net_quantity),
        net_amount = VALUES(net_amount)
`;

// 3. 按分类维度汇总
const aggregateByCategory = `
    INSERT INTO monthly_stats (
        stats_month, shop_id, category_id, product_id, order_status,
        total_quantity, total_amount, order_count,
        net_quantity, net_amount
    )
    SELECT
        DATE_FORMAT(sr.sale_date, '%Y-%m') as stats_month,
        NULL as shop_id,
        p.category_id,
        NULL as product_id,
        'completed' as order_status,

        SUM(sr.quantity) as total_quantity,
        COALESCE(SUM(sr.total_amount), 0) as total_amount,
        COUNT(DISTINCT sr.order_id) as order_count,

        SUM(sr.quantity) as net_quantity,
        COALESCE(SUM(sr.total_amount), 0) as net_amount
    FROM sales_record sr
    JOIN products p ON sr.product_id = p.id
    WHERE DATE_FORMAT(sr.sale_date, '%Y-%m') = ?
    GROUP BY stats_month, p.category_id
    ON DUPLICATE KEY UPDATE
        total_quantity = VALUES(total_quantity),
        total_amount = VALUES(total_amount),
        order_count = VALUES(order_count),
        net_quantity = VALUES(net_quantity),
        net_amount = VALUES(net_amount)
`;

// 4. 全局汇总
const aggregateGlobal = `
    INSERT INTO monthly_stats (
        stats_month, shop_id, category_id, product_id, order_status,
        total_quantity, total_amount, order_count,
        net_quantity, net_amount
    )
    SELECT
        DATE_FORMAT(sr.sale_date, '%Y-%m') as stats_month,
        NULL as shop_id,
        NULL as category_id,
        NULL as product_id,
        'completed' as order_status,

        SUM(sr.quantity) as total_quantity,
        COALESCE(SUM(sr.total_amount), 0) as total_amount,
        COUNT(DISTINCT sr.order_id) as order_count,

        SUM(sr.quantity) as net_quantity,
        COALESCE(SUM(sr.total_amount), 0) as net_amount
    FROM sales_record sr
    WHERE DATE_FORMAT(sr.sale_date, '%Y-%m') = ?
    ON DUPLICATE KEY UPDATE
        total_quantity = VALUES(total_quantity),
        total_amount = VALUES(total_amount),
        order_count = VALUES(order_count),
        net_quantity = VALUES(net_quantity),
        net_amount = VALUES(net_amount)
`;

// 计算同比数据
const calculateYoY = async (month) => {
    const lastYear = (parseInt(month.substring(0, 4)) - 1);
    const lastYearMonth = lastYear + month.substring(4);

    console.log(`计算同比: ${month} vs ${lastYearMonth}`);

    const sql = `
        UPDATE monthly_stats ms
        JOIN (
            SELECT shop_id, category_id, product_id, net_quantity, net_amount
            FROM monthly_stats
            WHERE stats_month = ? AND shop_id IS NOT NULL
        ) ms_ly ON ms_ly.shop_id = ms.shop_id
            AND ms_ly.category_id = ms.category_id
            AND ms_ly.product_id = ms.product_id
        SET ms.yoy_quantity = ms_ly.net_quantity,
            ms.yoy_amount = ms_ly.net_amount
        WHERE ms.stats_month = ?
    `;

    return new Promise((resolve, reject) => {
        connection.query(sql, [lastYearMonth, month], function(err, result) {
            if (err) reject(err);
            else resolve(result);
        });
    });
};

// 计算环比数据
const calculateQoQ = async (month) => {
    const parts = month.split('-');
    let year = parseInt(parts[0]);
    let mon = parseInt(parts[1]);

    mon--;
    if (mon <= 0) {
        mon = 12;
        year--;
    }
    const lastMonth = year + '-' + String(mon).padStart(2, '0');

    console.log(`计算环比: ${month} vs ${lastMonth}`);

    const sql = `
        UPDATE monthly_stats ms
        JOIN (
            SELECT shop_id, category_id, product_id, net_quantity, net_amount
            FROM monthly_stats
            WHERE stats_month = ? AND shop_id IS NOT NULL
        ) ms_lm ON ms_lm.shop_id = ms.shop_id
            AND ms_lm.category_id = ms.category_id
            AND ms_lm.product_id = ms.product_id
        SET ms.qoq_quantity = ms_lm.net_quantity,
            ms.qoq_amount = ms_lm.net_amount
        WHERE ms.stats_month = ?
    `;

    return new Promise((resolve, reject) => {
        connection.query(sql, [lastMonth, month], function(err, result) {
            if (err) reject(err);
            else resolve(result);
        });
    });
};

// 主函数：执行月度统计聚合
async function aggregateMonthlyStats(targetMonth = null) {
    const month = targetMonth || new Date().toISOString().slice(0, 7);

    console.log('========================================');
    console.log(`开始聚合月度统计数据: ${month}`);
    console.log('========================================\n');

    // 1. 按商品维度聚合
    console.log('1. 按商品维度聚合...');
    await new Promise((resolve, reject) => {
        connection.query(aggregateByProduct, [month], function(err, result) {
            if (err) console.error('   错误:', err.message);
            else console.log(`   完成，影响行数: ${result.affectedRows}`);
            resolve();
        });
    });

    // 2. 按店铺维度聚合
    console.log('\n2. 按店铺维度聚合...');
    await new Promise((resolve, reject) => {
        connection.query(aggregateByShop, [month], function(err, result) {
            if (err) console.error('   错误:', err.message);
            else console.log(`   完成，影响行数: ${result.affectedRows}`);
            resolve();
        });
    });

    // 3. 按分类维度聚合
    console.log('\n3. 按分类维度聚合...');
    await new Promise((resolve, reject) => {
        connection.query(aggregateByCategory, [month], function(err, result) {
            if (err) console.error('   错误:', err.message);
            else console.log(`   完成，影响行数: ${result.affectedRows}`);
            resolve();
        });
    });

    // 4. 全局汇总
    console.log('\n4. 全局汇总...');
    await new Promise((resolve, reject) => {
        connection.query(aggregateGlobal, [month], function(err, result) {
            if (err) console.error('   错误:', err.message);
            else console.log(`   完成，影响行数: ${result.affectedRows}`);
            resolve();
        });
    });

    // 5. 计算同比
    console.log('\n5. 计算同比...');
    try {
        await calculateYoY(month);
        console.log('   同比计算完成');
    } catch (err) {
        console.error('   错误:', err.message);
    }

    // 6. 计算环比
    console.log('\n6. 计算环比...');
    try {
        await calculateQoQ(month);
        console.log('   环比计算完成');
    } catch (err) {
        console.error('   错误:', err.message);
    }

    // 验证结果
    console.log('\n========================================');
    console.log('验证结果:');

    const verifySql = `
        SELECT
            stats_month,
            CASE
                WHEN shop_id IS NOT NULL AND category_id IS NOT NULL AND product_id IS NOT NULL THEN '商品维度'
                WHEN shop_id IS NOT NULL AND category_id IS NULL AND product_id IS NULL THEN '店铺维度'
                WHEN shop_id IS NULL AND category_id IS NOT NULL AND product_id IS NULL THEN '分类维度'
                ELSE '全局'
            END as dim_type,
            COUNT(*) as cnt,
            SUM(total_quantity) as total_qty,
            SUM(total_amount) as total_amt
        FROM monthly_stats
        WHERE stats_month = ?
        GROUP BY stats_month, dim_type
    `;

    connection.query(verifySql, [month], function(err, results) {
        if (err) {
            console.error('验证查询错误:', err.message);
        } else {
            results.forEach(r => {
                console.log(`   ${r.dim_type}: ${r.cnt} 条, 销量: ${r.total_qty}, 金额: ${r.total_amt}`);
            });
        }

        console.log('\n========================================');
        console.log('月度统计聚合完成！');
        console.log('========================================\n');

        connection.end();
        process.exit(0);
    });
}

// 运行聚合
const args = process.argv.slice(2);
const targetMonth = args[0] || null;
aggregateMonthlyStats(targetMonth);
