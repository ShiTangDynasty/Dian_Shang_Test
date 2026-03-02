/**
 * 销量统计优化迁移脚本
 * 1. 扩展 sales_record 表（添加 SKU、单价、金额字段）
 * 2. 创建聚合表：daily_sales, monthly_sales, yearly_sales
 * 3. 初始化历史聚合数据
 */

const { query } = require('../config/database');

async function up() {
    console.log('========================================');
    console.log('开始销量统计优化迁移...');
    console.log('========================================\n');

    // 1. 扩展 sales_record 表
    console.log('1. 扩展 sales_record 表...');

    // 检查并添加 sku_id 字段
    try {
        await query(`
            ALTER TABLE sales_record
            ADD COLUMN sku_id INT DEFAULT NULL COMMENT 'SKU ID' AFTER product_id
        `);
        console.log('   - sku_id 字段添加成功');
    } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
            console.log('   - sku_id 字段已存在');
        } else {
            console.log('   - sku_id 字段添加失败:', error.message);
        }
    }

    // 检查并添加 unit_price 字段
    try {
        await query(`
            ALTER TABLE sales_record
            ADD COLUMN unit_price DECIMAL(10, 2) DEFAULT NULL COMMENT '单价' AFTER quantity
        `);
        console.log('   - unit_price 字段添加成功');
    } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
            console.log('   - unit_price 字段已存在');
        } else {
            console.log('   - unit_price 字段添加失败:', error.message);
        }
    }

    // 检查并添加 total_amount 字段
    try {
        await query(`
            ALTER TABLE sales_record
            ADD COLUMN total_amount DECIMAL(10, 2) DEFAULT NULL COMMENT '总金额' AFTER unit_price
        `);
        console.log('   - total_amount 字段添加成功');
    } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
            console.log('   - total_amount 字段已存在');
        } else {
            console.log('   - total_amount 字段添加失败:', error.message);
        }
    }

    // 检查并添加 sale_time 字段
    try {
        await query(`
            ALTER TABLE sales_record
            ADD COLUMN sale_time TIME DEFAULT NULL COMMENT '销售时间' AFTER sale_date
        `);
        console.log('   - sale_time 字段添加成功');
    } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
            console.log('   - sale_time 字段已存在');
        } else {
            console.log('   - sale_time 字段添加失败:', error.message);
        }
    }

    // 检查并添加 timezone 字段
    try {
        await query(`
            ALTER TABLE sales_record
            ADD COLUMN timezone VARCHAR(10) DEFAULT 'UTC+8' COMMENT '时区' AFTER created_at
        `);
        console.log('   - timezone 字段添加成功');
    } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
            console.log('   - timezone 字段已存在');
        } else {
            console.log('   - timezone 字段添加失败:', error.message);
        }
    }

    // 2. 创建每日聚合表
    console.log('\n2. 创建 daily_sales 表...');

    const createDailyTable = `
        CREATE TABLE IF NOT EXISTS daily_sales (
            id INT PRIMARY KEY AUTO_INCREMENT,
            sale_date DATE NOT NULL COMMENT '销售日期',
            product_id INT NOT NULL COMMENT '商品ID',
            sku_id INT DEFAULT NULL COMMENT 'SKU ID',
            total_quantity INT DEFAULT 0 COMMENT '销售总量',
            total_amount DECIMAL(12, 2) DEFAULT 0.00 COMMENT '销售总额',
            order_count INT DEFAULT 0 COMMENT '订单数',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uk_date_product_sku (sale_date, product_id, sku_id),
            INDEX idx_date (sale_date),
            INDEX idx_product (product_id),
            INDEX idx_product_date (product_id, sale_date)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        COMMENT='每日销量聚合表'
    `;

    try {
        await query(createDailyTable);
        console.log('   daily_sales 表创建成功');
    } catch (error) {
        console.log('   daily_sales 表创建失败:', error.message);
    }

    // 3. 创建每月聚合表
    console.log('\n3. 创建 monthly_sales 表...');

    const createMonthlyTable = `
        CREATE TABLE IF NOT EXISTS monthly_sales (
            id INT PRIMARY KEY AUTO_INCREMENT,
            \`year_month\` VARCHAR(7) NOT NULL COMMENT '年月（YYYY-MM）',
            product_id INT NOT NULL COMMENT '商品ID',
            sku_id INT DEFAULT NULL COMMENT 'SKU ID',
            total_quantity INT DEFAULT 0 COMMENT '月销售总量',
            total_amount DECIMAL(12, 2) DEFAULT 0.00 COMMENT '月销售总额',
            order_count INT DEFAULT 0 COMMENT '订单数',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uk_month_product_sku (\`year_month\`, product_id, sku_id),
            INDEX idx_year_month (\`year_month\`),
            INDEX idx_product (product_id),
            INDEX idx_product_month (product_id, \`year_month\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        COMMENT='每月销量聚合表'
    `;

    try {
        await query(createMonthlyTable);
        console.log('   monthly_sales 表创建成功');
    } catch (error) {
        console.log('   monthly_sales 表创建失败:', error.message);
    }

    // 4. 创建每年聚合表
    console.log('\n4. 创建 yearly_sales 表...');

    const createYearlyTable = `
        CREATE TABLE IF NOT EXISTS yearly_sales (
            id INT PRIMARY KEY AUTO_INCREMENT,
            \`year\` YEAR NOT NULL COMMENT '年份',
            product_id INT NOT NULL COMMENT '商品ID',
            sku_id INT DEFAULT NULL COMMENT 'SKU ID',
            total_quantity INT DEFAULT 0 COMMENT '年销售总量',
            total_amount DECIMAL(12, 2) DEFAULT 0.00 COMMENT '年销售总额',
            order_count INT DEFAULT 0 COMMENT '订单数',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uk_year_product_sku (\`year\`, product_id, sku_id),
            INDEX idx_year (\`year\`),
            INDEX idx_product (product_id),
            INDEX idx_product_year (product_id, \`year\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        COMMENT='每年销量聚合表'
    `;

    try {
        await query(createYearlyTable);
        console.log('   yearly_sales 表创建成功');
    } catch (error) {
        console.log('   yearly_sales 表创建失败:', error.message);
    }

    // 5. 检查并初始化历史数据（如果 sales_record 有数据）
    console.log('\n5. 检查并初始化历史聚合数据...');

    const [countResult] = await query('SELECT COUNT(*) as cnt FROM sales_record');
    const recordCount = countResult.cnt;

    if (recordCount > 0) {
        console.log(`   检测到 ${recordCount} 条销售记录，开始初始化聚合数据...`);

        // 初始化每日数据（最近 30 天）
        console.log('   - 初始化每日数据（最近 30 天）...');
        try {
            await query(`
                INSERT INTO daily_sales (
                    sale_date, product_id, total_quantity, order_count, created_at, updated_at
                )
                SELECT
                    sale_date,
                    product_id,
                    SUM(quantity) as total_quantity,
                    COUNT(DISTINCT order_id) as order_count,
                    NOW() as created_at,
                    NOW() as updated_at
                FROM sales_record
                WHERE sale_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
                GROUP BY sale_date, product_id
                ON DUPLICATE KEY UPDATE
                    total_quantity = VALUES(total_quantity),
                    order_count = VALUES(order_count)
            `);
            console.log('     每日数据初始化完成');
        } catch (error) {
            console.log('     每日数据初始化失败:', error.message);
        }

        // 初始化每月数据
        console.log('   - 初始化每月数据...');
        try {
            await query(`
                INSERT INTO monthly_sales (
                    \`year_month\`, product_id, total_quantity, order_count, created_at, updated_at
                )
                SELECT
                    DATE_FORMAT(sale_date, '%Y-%m') as year_month,
                    product_id,
                    SUM(quantity) as total_quantity,
                    COUNT(DISTINCT order_id) as order_count,
                    NOW() as created_at,
                    NOW() as updated_at
                FROM sales_record
                GROUP BY \`year_month\`, product_id
                ON DUPLICATE KEY UPDATE
                    total_quantity = VALUES(total_quantity),
                    order_count = VALUES(order_count)
            `);
            console.log('     每月数据初始化完成');
        } catch (error) {
            console.log('     每月数据初始化失败:', error.message);
        }

        // 初始化每年数据
        console.log('   - 初始化每年数据...');
        try {
            await query(`
                INSERT INTO yearly_sales (
                    \`year\`, product_id, total_quantity, order_count, created_at, updated_at
                )
                SELECT
                    YEAR(sale_date) as \`year\`,
                    product_id,
                    SUM(quantity) as total_quantity,
                    COUNT(DISTINCT order_id) as order_count,
                    NOW() as created_at,
                    NOW() as updated_at
                FROM sales_record
                GROUP BY \`year\`, product_id
                ON DUPLICATE KEY UPDATE
                    total_quantity = VALUES(total_quantity),
                    order_count = VALUES(order_count)
            `);
            console.log('     每年数据初始化完成');
        } catch (error) {
            console.log('     每年数据初始化失败:', error.message);
        }
    } else {
        console.log('   sales_record 表为空，跳过历史数据初始化');
        console.log('   建议运行 seed-sales-data.js 填充测试数据');
    }

    console.log('\n========================================');
    console.log('销量统计优化迁移完成！');
    console.log('========================================\n');

    // 显示聚合表统计
    try {
        const [dailyCount] = await query('SELECT COUNT(*) as cnt FROM daily_sales');
        const [monthlyCount] = await query('SELECT COUNT(*) as cnt FROM monthly_sales');
        const [yearlyCount] = await query('SELECT COUNT(*) as cnt FROM yearly_sales');

        console.log('聚合表统计:');
        console.log(`  - daily_sales: ${dailyCount.cnt} 条记录`);
        console.log(`  - monthly_sales: ${monthlyCount.cnt} 条记录`);
        console.log(`  - yearly_sales: ${yearlyCount.cnt} 条记录`);
    } catch (error) {
        console.log('统计查询失败:', error.message);
    }
}

async function down() {
    console.log('========================================');
    console.log('开始回滚销量统计优化...');
    console.log('========================================\n');

    // 删除聚合表
    console.log('1. 删除聚合表...');
    await query('DROP TABLE IF EXISTS daily_sales');
    console.log('   daily_sales 表已删除');

    await query('DROP TABLE IF EXISTS monthly_sales');
    console.log('   monthly_sales 表已删除');

    await query('DROP TABLE IF EXISTS yearly_sales');
    console.log('   yearly_sales 表已删除');

    // 回滚 sales_record 表
    console.log('\n2. 回滚 sales_record 表...');

    const columnsToDrop = ['sku_id', 'unit_price', 'total_amount', 'sale_time', 'timezone'];

    for (const col of columnsToDrop) {
        try {
            await query(`ALTER TABLE sales_record DROP COLUMN ${col}`);
            console.log(`   - ${col} 字段已删除`);
        } catch (error) {
            console.log(`   - ${col} 字段删除失败（可能不存在）:`, error.message);
        }
    }

    console.log('\n========================================');
    console.log('销量统计优化回滚完成');
    console.log('========================================\n');
}

// 执行迁移
if (require.main === module) {
    (async () => {
        try {
            await up();
            console.log('迁移成功');
            process.exit(0);
        } catch (error) {
            console.error('迁移失败:', error);
            process.exit(1);
        }
    })();
}

module.exports = { up, down };
