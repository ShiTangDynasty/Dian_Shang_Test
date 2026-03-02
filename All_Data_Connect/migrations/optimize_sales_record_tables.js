/**
 * 优化销售数据表结构
 * 添加 unit_price 和 sku_id 字段到 sales_record 表
 * 修复 daily_sales 聚合计算
 */

const { query } = require('../config/database');

async function up() {
    console.log('\n========== 优化销售数据表结构 ==========\n');

    // 1. 为 sales_record 表添加缺失字段
    console.log('1. 为 sales_record 表添加缺失字段...');

    // 添加 unit_price 字段
    try {
        await query(`
            ALTER TABLE sales_record
            ADD COLUMN unit_price DECIMAL(10, 2) NOT NULL DEFAULT 0 COMMENT '单价'
        `);
        console.log('   - unit_price 字段添加成功');
    } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
            console.log('   - unit_price 字段已存在，跳过');
        } else {
            console.log('   - unit_price 添加失败:', error.message);
        }
    }

    // 添加 sku_id 字段
    try {
        await query(`
            ALTER TABLE sales_record
            ADD COLUMN sku_id INT DEFAULT NULL COMMENT 'SKU ID'
        `);
        console.log('   - sku_id 字段添加成功');
    } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
            console.log('   - sku_id 字段已存在，跳过');
        } else {
            console.log('   - sku_id 添加失败:', error.message);
        }
    }

    // 添加 merchant_id 字段（如果需要按商户统计）
    try {
        await query(`
            ALTER TABLE sales_record
            ADD COLUMN merchant_id INT DEFAULT NULL COMMENT '商户ID'
        `);
        console.log('   - merchant_id 字段添加成功');
    } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
            console.log('   - merchant_id 字段已存在，跳过');
        } else {
            console.log('   - merchant_id 添加失败:', error.message);
        }
    }

    // 添加 order_id 索引（如果订单ID是字符串）
    try {
        await query(`
            ALTER TABLE sales_record
            MODIFY COLUMN order_id VARCHAR(64) COMMENT '关联订单ID'
        `);
        console.log('   - order_id 字段类型修改成功');
    } catch (error) {
        console.log('   - order_id 字段类型修改:', error.message);
    }

    // 2. 为 daily_sales 表添加平均单价字段
    console.log('\n2. 为 daily_sales 表添加平均单价字段...');

    try {
        await query(`
            ALTER TABLE daily_sales
            ADD COLUMN avg_price DECIMAL(10, 2) NOT NULL DEFAULT 0 COMMENT '平均单价'
        `);
        console.log('   - avg_price 字段添加成功');
    } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
            console.log('   - avg_price 字段已存在，跳过');
        } else {
            console.log('   - avg_price 添加失败:', error.message);
        }
    }

    // 3. 添加复合索引提高查询性能
    console.log('\n3. 添加复合索引...');

    try {
        await query(`
            CREATE INDEX idx_sales_record_date_product
            ON sales_record(sale_date, product_id)
        `);
        console.log('   - sales_record 复合索引创建成功');
    } catch (error) {
        if (error.code === 'ER_DUP_INDEX') {
            console.log('   - sales_record 复合索引已存在，跳过');
        } else {
            console.log('   - 索引创建失败:', error.message);
        }
    }

    try {
        await query(`
            CREATE INDEX idx_daily_product_date
            ON daily_sales(product_id, sale_date)
        `);
        console.log('   - daily_sales 复合索引创建成功');
    } catch (error) {
        if (error.code === 'ER_DUP_INDEX') {
            console.log('   - daily_sales 复合索引已存在，跳过');
        } else {
            console.log('   - 索引创建失败:', error.message);
        }
    }

    // 4. 修复历史数据（如果有商品价格信息）
    console.log('\n4. 检查并修复历史数据...');

    // 检查是否有 unit_price = 0 的记录
    const zeroPriceCount = await query(`
        SELECT COUNT(*) as count FROM sales_record WHERE unit_price = 0
    `);

    if (zeroPriceCount[0].count > 0) {
        console.log(`   - 发现 ${zeroPriceCount[0].count} 条 unit_price 为 0 的记录`);
        console.log('   - 建议：从 products 表同步价格到 sales_record');

        // 尝试从 products 表同步价格
        try {
            const updateResult = await query(`
                UPDATE sales_record sr
                INNER JOIN products p ON sr.product_id = p.id
                SET sr.unit_price = p.price
                WHERE sr.unit_price = 0
            `);
            console.log(`   - 已同步 ${updateResult.affectedRows} 条记录的价格`);
        } catch (error) {
            console.log('   - 价格同步失败:', error.message);
        }
    } else {
        console.log('   - 所有记录已有有效价格');
    }

    console.log('\n========== 优化完成 ==========\n');
}

async function down() {
    console.log('\n========== 回滚销售数据表结构 ==========\n');

    try {
        await query(`
            ALTER TABLE sales_record
            DROP COLUMN unit_price,
            DROP COLUMN sku_id,
            DROP COLUMN merchant_id
        `);
        console.log('   - sales_record 字段已删除');
    } catch (error) {
        console.log('   - 删除字段失败:', error.message);
    }

    try {
        await query(`
            ALTER TABLE daily_sales
            DROP COLUMN avg_price
        `);
        console.log('   - daily_sales 字段已删除');
    } catch (error) {
        console.log('   - 删除字段失败:', error.message);
    }

    console.log('\n========== 回滚完成 ==========\n');
}

// 执行迁移
if (require.main === module) {
    (async () => {
        try {
            await up();
            console.log('迁移完成');
            process.exit(0);
        } catch (error) {
            console.error('迁移失败:', error);
            process.exit(1);
        }
    })();
}

module.exports = { up, down };
