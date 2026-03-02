const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
    const conn = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    console.log('重建 2026-02 月的 monthly_sales...\n');

    // 使用正确的 SQL（没有 sku_id）
    const sql = `
        INSERT INTO monthly_sales (
            \`year_month\`, product_id, merchant_id, category_id,
            total_quantity, total_amount, order_count, customer_count,
            avg_price, max_single_amount, min_single_amount,
            first_sale_date, last_sale_date, days_with_sales, is_current_month,
            created_at, updated_at
        )
        SELECT
            DATE_FORMAT(sr.sale_date, '%Y-%m') as year_month,
            sr.product_id,
            MAX(sr.merchant_id) as merchant_id,
            MAX(p.category_id) as category_id,
            SUM(sr.quantity) as total_quantity,
            COALESCE(SUM(sr.quantity * sr.unit_price), 0) as total_amount,
            COUNT(DISTINCT sr.order_id) as order_count,
            COUNT(DISTINCT sr.order_id) as customer_count,
            COALESCE(AVG(sr.unit_price), 0) as avg_price,
            COALESCE(MAX(sr.quantity * sr.unit_price), 0) as max_single_amount,
            COALESCE(MIN(sr.quantity * sr.unit_price), 0) as min_single_amount,
            MIN(sr.sale_date) as first_sale_date,
            MAX(sr.sale_date) as last_sale_date,
            COUNT(DISTINCT DATE(sr.sale_date)) as days_with_sales,
            1 as is_current_month,
            NOW() as created_at,
            NOW() as updated_at
        FROM sales_record sr
        LEFT JOIN products p ON sr.product_id = p.id
        WHERE DATE_FORMAT(sr.sale_date, '%Y-%m') = '2026-02'
        GROUP BY \`year_month\`, sr.product_id
        ON DUPLICATE KEY UPDATE
            total_quantity = VALUES(total_quantity),
            total_amount = VALUES(total_amount),
            order_count = VALUES(order_count),
            customer_count = VALUES(customer_count),
            avg_price = VALUES(avg_price),
            max_single_amount = VALUES(max_single_amount),
            min_single_amount = VALUES(min_single_amount),
            first_sale_date = VALUES(first_sale_date),
            last_sale_date = VALUES(last_sale_date),
            days_with_sales = VALUES(days_with_sales),
            is_current_month = VALUES(is_current_month),
            category_id = VALUES(category_id),
            updated_at = NOW()
    `;

    const [result] = await conn.query(sql);
    console.log('月度数据重建完成，影响行数:', result.affectedRows);

    // 验证
    const [rows] = await conn.query('SELECT * FROM monthly_sales WHERE `year_month` = ? ORDER BY product_id', ['2026-02']);
    console.log('\n2026-02 monthly_sales:');
    console.table(rows);

    // 重建2026年年度数据
    console.log('\n=== 重建2026年年度数据 ===');
    const yearSql = `
        INSERT INTO yearly_sales (
            \`year\`, product_id, merchant_id, category_id,
            total_quantity, total_amount, order_count, customer_count,
            avg_price, max_single_amount, min_single_amount,
            first_sale_month, last_sale_month, months_with_sales, is_current_year,
            created_at, updated_at
        )
        SELECT
            2026 as \`year\`,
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
        WHERE ms.year_month <= '2026-02'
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

    const [yearResult] = await conn.query(yearSql);
    console.log('年度数据重建完成，影响行数:', yearResult.affectedRows);

    // 最终验证
    console.log('\n=== 最终验证 ===');
    const [yearRows] = await conn.query('SELECT * FROM yearly_sales WHERE `year` = 2026 ORDER BY product_id');
    console.table(yearRows);

    await conn.end();
    console.log('\n完成！');
})();
