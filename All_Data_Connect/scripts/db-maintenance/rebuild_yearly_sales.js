/**
 * 重建年度销量数据
 * 从 monthly_sales 表聚合数据到 yearly_sales 表
 *
 * 使用方法: node rebuild_yearly_sales.js [年份]
 * 示例:
 *   node rebuild_yearly_sales.js        # 重建当年数据
 *   node rebuild_yearly_sales.js 2025    # 重建2025年数据
 */

const { query } = require('../../config/database');

// 获取 UTC+8 时区的日期
function getUTC8Date() {
    const now = new Date();
    const utc8Time = new Date(now.getTime() + (8 * 60 * 60 * 1000));
    return utc8Time;
}

function getUTC8YearMonth() {
    return getUTC8Date().toISOString().slice(0, 7); // YYYY-MM
}

function getUTC8Year() {
    return getUTC8Date().getFullYear();
}

async function rebuildYearlySales(targetYear = null) {
    const year = targetYear || getUTC8Year();
    const currentYear = getUTC8Year();
    const currentMonth = getUTC8YearMonth();

    // 判断是否为当年，如果是则只统计到当月
    const isCurrentYear = year === currentYear;

    console.log(`[${new Date().toISOString()}] 开始重建年份 ${year} 的年度销量数据...`);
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
        params = [year, currentMonth];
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
        params = [year, year];
    }

    try {
        const result = await query(sql, params);
        console.log(`年度销量重建完成，影响行数: ${result.affectedRows}`);

        // 显示重建后的数据样例
        const sampleData = await query(
            'SELECT * FROM yearly_sales WHERE `year` = ? LIMIT 5',
            [year]
        );
        console.log(`\n年份 ${year} 年度销量数据样例:`);
        console.log(JSON.stringify(sampleData, null, 2));

        return result;
    } catch (error) {
        console.error('年度销量重建失败:', error.message);
        throw error;
    }
}

// 获取命令行参数
const yearArg = process.argv[2];
const targetYear = yearArg ? parseInt(yearArg, 10) : null;

console.log('========================================');
console.log('年度销量数据重建工具');
console.log('========================================');
console.log(`目标年份: ${targetYear || getUTC8Year()} (当前年份: ${getUTC8Year()})`);
console.log('');

rebuildYearlySales(targetYear)
    .then(() => {
        console.log('\n========================================');
        console.log('重建完成！');
        console.log('========================================');
        process.exit(0);
    })
    .catch(err => {
        console.error('重建失败:', err);
        process.exit(1);
    });
