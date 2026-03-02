/**
 * 销量数据填充脚本
 * 为现有商品生成模拟销量数据
 */

const { query } = require('../../config/database');

async function seedSalesData() {
    console.log('开始填充销量数据...');

    // 获取所有商品
    const products = await query('SELECT id, name FROM products LIMIT 50');
    console.log(`找到 ${products.length} 个商品`);

    if (products.length === 0) {
        console.log('没有商品数据，请先添加商品');
        return;
    }

    // 清空现有销量数据
    await query('DELETE FROM sales_record');
    console.log('已清空现有销量数据');

    const now = new Date();
    let totalRecords = 0;

    // 为每个商品生成过去12个月 + 当月的销量数据
    for (const product of products) {
        // 随机生成月销量 (10-200)
        const baseSales = Math.floor(Math.random() * 190) + 10;

        // 生成过去12个月的数据
        for (let i = 1; i <= 12; i++) {
            // 计算月份（i=1是上个月）
            const date = new Date(now.getFullYear(), now.getMonth() - i, 1);

            // 每月销量有波动 (±30%)
            const monthlyVariation = 1 + (Math.random() * 0.6 - 0.3);
            const quantity = Math.floor(baseSales * monthlyVariation);

            // 分散成多个订单日期
            const ordersThisMonth = Math.floor(Math.random() * 5) + 1;
            const quantityPerOrder = Math.ceil(quantity / ordersThisMonth);

            for (let j = 0; j < ordersThisMonth; j++) {
                // 随机日期
                const day = Math.floor(Math.random() * 28) + 1;
                const orderDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

                await query(
                    'INSERT INTO sales_record (product_id, quantity, sale_date, order_id) VALUES (?, ?, ?, ?)',
                    [product.id, quantityPerOrder, orderDate, Math.floor(Math.random() * 10000) + 1]
                );
                totalRecords++;
            }
        }

        // 生成当月数据（本月）
        const monthQuantity = Math.floor(baseSales * (0.8 + Math.random() * 0.4)); // 当月80%-120%的基准销量
        const monthDays = now.getDate(); // 到今天为止的天数
        const monthOrders = Math.floor(Math.random() * 5) + 1;
        const monthQuantityPerOrder = Math.ceil(monthQuantity / monthOrders);

        for (let j = 0; j < monthOrders; j++) {
            const day = Math.floor(Math.random() * monthDays) + 1;
            const orderDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

            await query(
                'INSERT INTO sales_record (product_id, quantity, sale_date, order_id) VALUES (?, ?, ?, ?)',
                [product.id, monthQuantityPerOrder, orderDate, Math.floor(Math.random() * 10000) + 1]
            );
            totalRecords++;
        }

        // 随机生成今日销量（30%概率有今日订单）
        if (Math.random() < 0.3) {
            const todayQty = Math.floor(Math.random() * 5) + 1;
            const todayStr = now.toISOString().split('T')[0];
            await query(
                'INSERT INTO sales_record (product_id, quantity, sale_date, order_id) VALUES (?, ?, ?, ?)',
                [product.id, todayQty, todayStr, Math.floor(Math.random() * 10000) + 1]
            );
            totalRecords++;
        }

        console.log(`  - ${product.name}: 已添加销量数据`);
    }

    console.log(`\n完成！共添加 ${totalRecords} 条销量记录`);

    // 显示统计
    const stats = await query(`
        SELECT
            COALESCE(SUM(quantity), 0) as total_sales,
            COUNT(DISTINCT product_id) as product_count,
            COUNT(DISTINCT order_id) as order_count
        FROM sales_record
    `);
    console.log('\n=== 销量统计 ===');
    console.log(`总销量: ${stats[0].total_sales}`);
    console.log(`商品数: ${stats[0].product_count}`);
    console.log(`订单数: ${stats[0].order_count}`);
}

if (require.main === module) {
    seedSalesData()
        .then(() => process.exit(0))
        .catch(err => {
            console.error('填充失败:', err);
            process.exit(1);
        });
}

module.exports = { seedSalesData };
