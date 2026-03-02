/**
 * 直接执行SQL重建年度销量数据
 * 不需要修改 server.js，直接操作数据库
 */

const mysql = require('mysql2/promise');
require('dotenv').config();

async function rebuildYearlyData() {
    // 创建数据库连接
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'shopping_website_one',
        charset: 'utf8mb4'
    });

    console.log('数据库连接成功\n');

    const currentYear = 2026;
    const currentMonth = '2026-02';

    // 1. 先查看 monthly_sales 数据
    console.log('=== 检查 monthly_sales 数据 ===');
    const [monthlyData] = await connection.query(
        'SELECT `year_month`, COUNT(*) as cnt, SUM(total_quantity) as qty FROM monthly_sales GROUP BY `year_month` ORDER BY `year_month`'
    );
    console.table(monthlyData);

    // 2. 重建2026年数据（当前年份，仅到本月）
    console.log('\n=== 重建2026年数据 ===');
    let sql = `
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

    const [result] = await connection.query(sql, [currentYear, currentMonth]);
    console.log(`2026年数据重建完成，影响行数: ${result.affectedRows}`);

    // 3. 重建2025年数据（历史年份，整年）
    console.log('\n=== 重建2025年数据 ===');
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

    const [result2] = await connection.query(sql, [2025, 2025]);
    console.log(`2025年数据重建完成，影响行数: ${result2.affectedRows}`);

    // 4. 查看重建后的数据
    console.log('\n=== 重建后的 yearly_sales 数据 ===');
    const [yearlyData] = await connection.query(
        'SELECT * FROM yearly_sales ORDER BY `year`, product_id LIMIT 10'
    );
    console.table(yearlyData);

    await connection.end();
    console.log('\n========== 重建完成 ==========');
}

rebuildYearlyData()
    .then(() => process.exit(0))
    .catch(err => {
        console.error('错误:', err.message);
        process.exit(1);
    });
