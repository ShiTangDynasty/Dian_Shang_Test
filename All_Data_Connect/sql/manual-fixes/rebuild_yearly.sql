-- 重建年度销量数据SQL脚本
-- 从 monthly_sales 表聚合数据到 yearly_sales 表
-- 当前年份(2026)仅统计到本月(02)

-- 先查看 monthly_sales 表中的数据情况
SELECT '=== 检查 monthly_sales 数据 ===' as info;
SELECT COUNT(*) as monthly_count FROM monthly_sales;
SELECT MIN(year_month) as earliest_month, MAX(year_month) as latest_month FROM monthly_sales;

-- 查看 2025 年数据
SELECT '=== 2025年 monthly_sales 数据 ===' as info;
SELECT year_month, COUNT(*) as product_count, SUM(total_quantity) as total_qty
FROM monthly_sales
WHERE year_month LIKE '2025-%'
GROUP BY year_month
ORDER BY year_month;

-- 查看 2026 年数据(当前年份)
SELECT '=== 2026年 monthly_sales 数据 ===' as info;
SELECT year_month, COUNT(*) as product_count, SUM(total_quantity) as total_qty
FROM monthly_sales
WHERE year_month LIKE '2026-%'
GROUP BY year_month
ORDER BY year_month;

-- 删除旧的 yearly_sales 数据(可选)
-- DELETE FROM yearly_sales WHERE `year` = 2025;
-- DELETE FROM yearly_sales WHERE `year` = 2026;

-- 重建 2025 年数据(整年)
SELECT '=== 重建2025年数据 ===' as info;
INSERT INTO yearly_sales (
    `year`, product_id, merchant_id, category_id,
    total_quantity, total_amount, order_count, customer_count,
    avg_price, max_single_amount, min_single_amount,
    first_sale_month, last_sale_month, months_with_sales, is_current_year,
    created_at, updated_at
)
SELECT
    2025 as `year`,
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
WHERE ms.year_month LIKE '2025-%'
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
    updated_at = NOW();

-- 重建 2026 年数据(仅到本月)
SELECT '=== 重建2026年数据 ===' as info;
INSERT INTO yearly_sales (
    `year`, product_id, merchant_id, category_id,
    total_quantity, total_amount, order_count, customer_count,
    avg_price, max_single_amount, min_single_amount,
    first_sale_month, last_sale_month, months_with_sales, is_current_year,
    created_at, updated_at
)
SELECT
    2026 as `year`,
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
    updated_at = NOW();

-- 查看重建后的 yearly_sales 数据
SELECT '=== 重建后的 yearly_sales 数据 ===' as info;
SELECT `year`, product_id, total_quantity, total_amount, first_sale_month, last_sale_month, months_with_sales, is_current_year
FROM yearly_sales
ORDER BY `year`, product_id
LIMIT 10;
