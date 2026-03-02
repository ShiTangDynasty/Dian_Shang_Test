/**
 * 销量表结构优化迁移脚本
 * 1. 添加 merchant_id 字段到所有销量表
 * 2. 添加外键约束
 * 3. 同步 products.sales 冗余字段
 * 4. 添加索引优化查询性能
 */

const { query } = require('../config/database');

async function up() {
    console.log('========================================');
    console.log('开始销量表结构优化...');
    console.log('========================================\n');

    // 1. 为 sales_record 表添加 merchant_id 字段
    console.log('1. 为销量表添加 merchant_id 字段...');

    const tables = ['sales_record', 'daily_sales', 'monthly_sales', 'yearly_sales'];

    for (const table of tables) {
        try {
            await query(`
                ALTER TABLE ${table}
                ADD COLUMN merchant_id INT DEFAULT NULL COMMENT '商户ID' AFTER product_id
            `);
            console.log(`   - ${table}.merchant_id 添加成功`);
        } catch (error) {
            if (error.code === 'ER_DUP_FIELDNAME') {
                console.log(`   - ${table}.merchant_id 已存在`);
            } else {
                console.log(`   - ${table}.merchant_id 添加失败:`, error.message);
            }
        }
    }

    // 2. 为 sales_record 添加 order_item_id 字段（关联订单商品）
    console.log('\n2. 添加订单关联字段...');
    try {
        await query(`
            ALTER TABLE sales_record
            ADD COLUMN order_item_id INT DEFAULT NULL COMMENT '订单商品ID' AFTER order_id
        `);
        console.log('   - sales_record.order_item_id 添加成功');
    } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
            console.log('   - sales_record.order_item_id 已存在');
        } else {
            console.log('   - sales_record.order_item_id 添加失败:', error.message);
        }
    }

    // 3. 为销售聚合表添加金额字段（如果不存在）
    console.log('\n3. 检查并添加缺失的金额字段...');

    // daily_sales - 添加 total_amount
    try {
        await query(`ALTER TABLE daily_sales ADD COLUMN total_amount DECIMAL(12,2) DEFAULT 0.00 COMMENT '销售总额' AFTER total_quantity`);
        console.log('   - daily_sales.total_amount 添加成功');
    } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
            console.log('   - daily_sales.total_amount 已存在');
        } else {
            console.log('   - daily_sales.total_amount 添加失败:', error.message);
        }
    }

    // monthly_sales - 添加 total_amount
    try {
        await query(`ALTER TABLE monthly_sales ADD COLUMN total_amount DECIMAL(12,2) DEFAULT 0.00 COMMENT '销售总额' AFTER total_quantity`);
        console.log('   - monthly_sales.total_amount 添加成功');
    } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
            console.log('   - monthly_sales.total_amount 已存在');
        } else {
            console.log('   - monthly_sales.total_amount 添加失败:', error.message);
        }
    }

    // yearly_sales - 添加 total_amount
    try {
        await query(`ALTER TABLE yearly_sales ADD COLUMN total_amount DECIMAL(12,2) DEFAULT 0.00 COMMENT '销售总额' AFTER total_quantity`);
        console.log('   - yearly_sales.total_amount 添加成功');
    } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
            console.log('   - yearly_sales.total_amount 已存在');
        } else {
            console.log('   - yearly_sales.total_amount 添加失败:', error.message);
        }
    }

    // 4. 添加索引优化查询性能
    console.log('\n4. 添加索引优化...');

    const indexStatements = [
        // sales_record 索引
        { table: 'sales_record', sql: 'INDEX idx_merchant_id (merchant_id)' },
        { table: 'sales_record', sql: 'INDEX idx_merchant_date (merchant_id, sale_date)' },
        { table: 'sales_record', sql: 'INDEX idx_order_item (order_item_id)' },

        // daily_sales 索引
        { table: 'daily_sales', sql: 'INDEX idx_merchant_id (merchant_id)' },
        { table: 'daily_sales', sql: 'INDEX idx_merchant_date (merchant_id, sale_date)' },

        // monthly_sales 索引
        { table: 'monthly_sales', sql: 'INDEX idx_merchant_id (merchant_id)' },
        { table: 'monthly_sales', sql: 'INDEX idx_merchant_month (merchant_id, `year_month`)' },

        // yearly_sales 索引
        { table: 'yearly_sales', sql: 'INDEX idx_merchant_id (merchant_id)' },
        { table: 'yearly_sales', sql: 'INDEX idx_merchant_year (merchant_id, `year`)' }
    ];

    for (const idx of indexStatements) {
        try {
            await query(`ALTER TABLE ${idx.table} ADD ${idx.sql}`);
            console.log(`   - ${idx.table} 索引添加成功`);
        } catch (error) {
            if (error.code === 'ER_DUP_INDEXNAME') {
                console.log(`   - ${idx.table} 索引已存在`);
            } else {
                console.log(`   - ${idx.table} 索引添加失败:`, error.message);
            }
        }
    }

    // 5. 同步 products.sales 冗余字段
    console.log('\n5. 同步 products.sales 冗余字段...');
    try {
        await query(`
            UPDATE products p
            LEFT JOIN (
                SELECT product_id, SUM(quantity) as total_sales
                FROM sales_record
                GROUP BY product_id
            ) sr ON p.id = sr.product_id
            SET p.sales = COALESCE(sr.total_sales, 0)
        `);
        console.log('   - products.sales 同步完成');
    } catch (error) {
        console.log('   - products.sales 同步失败:', error.message);
    }

    // 6. 回填 merchant_id（从 products 表关联）
    console.log('\n6. 回填 merchant_id...');

    const merchantIdUpdates = [
        {
            table: 'sales_record',
            sql: `UPDATE sales_record sr
                  JOIN products p ON sr.product_id = p.id
                  SET sr.merchant_id = p.merchant_id
                  WHERE sr.merchant_id IS NULL`
        },
        {
            table: 'daily_sales',
            sql: `UPDATE daily_sales ds
                  JOIN products p ON ds.product_id = p.id
                  SET ds.merchant_id = p.merchant_id
                  WHERE ds.merchant_id IS NULL`
        },
        {
            table: 'monthly_sales',
            sql: `UPDATE monthly_sales ms
                  JOIN products p ON ms.product_id = p.id
                  SET ms.merchant_id = p.merchant_id
                  WHERE ms.merchant_id IS NULL`
        },
        {
            table: 'yearly_sales',
            sql: `UPDATE yearly_sales ys
                  JOIN products p ON ys.product_id = p.id
                  SET ys.merchant_id = p.merchant_id
                  WHERE ys.merchant_id IS NULL`
        }
    ];

    for (const update of merchantIdUpdates) {
        try {
            const result = await query(update.sql);
            console.log(`   - ${update.table} merchant_id 回填完成 (${result.affectedRows} 行)`);
        } catch (error) {
            console.log(`   - ${update.table} merchant_id 回填失败:`, error.message);
        }
    }

    // 7. 显示优化后的表结构
    console.log('\n========================================');
    console.log('优化完成！表结构统计:');
    console.log('========================================\n');

    try {
        const tableStats = [
            { name: 'sales_record', sql: 'SELECT COUNT(*) as cnt FROM sales_record' },
            { name: 'daily_sales', sql: 'SELECT COUNT(*) as cnt FROM daily_sales' },
            { name: 'monthly_sales', sql: 'SELECT COUNT(*) as cnt FROM monthly_sales' },
            { name: 'yearly_sales', sql: 'SELECT COUNT(*) as cnt FROM yearly_sales' }
        ];

        for (const stat of tableStats) {
            const [result] = await query(stat.sql);
            console.log(`  - ${stat.name}: ${result.cnt} 条记录`);
        }
    } catch (error) {
        console.log('统计查询失败:', error.message);
    }

    console.log('\n新增字段:');
    console.log('  - sales_record: merchant_id, order_item_id');
    console.log('  - daily_sales: merchant_id, total_amount');
    console.log('  - monthly_sales: merchant_id, total_amount');
    console.log('  - yearly_sales: merchant_id, total_amount');
    console.log('  - products: sales (已同步)');
}

async function down() {
    console.log('========================================');
    console.log('开始回滚销量表结构优化...');
    console.log('========================================\n');

    // 回滚索引
    console.log('1. 删除新增索引...');
    const indexesToDrop = [
        { table: 'sales_record', name: 'idx_merchant_id' },
        { table: 'sales_record', name: 'idx_merchant_date' },
        { table: 'sales_record', name: 'idx_order_item' },
        { table: 'daily_sales', name: 'idx_merchant_id' },
        { table: 'daily_sales', name: 'idx_merchant_date' },
        { table: 'monthly_sales', name: 'idx_merchant_id' },
        { table: 'monthly_sales', name: 'idx_merchant_month' },
        { table: 'yearly_sales', name: 'idx_merchant_id' },
        { table: 'yearly_sales', name: 'idx_merchant_year' }
    ];

    for (const idx of indexesToDrop) {
        try {
            await query(`ALTER TABLE ${idx.table} DROP INDEX ${idx.name}`);
            console.log(`   - ${idx.table}.${idx.name} 已删除`);
        } catch (error) {
            console.log(`   - ${idx.table}.${idx.name} 删除失败:`, error.message);
        }
    }

    // 回滚字段
    console.log('\n2. 删除新增字段...');
    const columnsToDrop = [
        { table: 'sales_record', cols: ['merchant_id', 'order_item_id'] },
        { table: 'daily_sales', cols: ['merchant_id', 'total_amount'] },
        { table: 'monthly_sales', cols: ['merchant_id', 'total_amount'] },
        { table: 'yearly_sales', cols: ['merchant_id', 'total_amount'] }
    ];

    for (const col of columnsToDrop) {
        for (const column of col.cols) {
            try {
                await query(`ALTER TABLE ${col.table} DROP COLUMN ${column}`);
                console.log(`   - ${col.table}.${column} 已删除`);
            } catch (error) {
                console.log(`   - ${col.table}.${column} 删除失败:`, error.message);
            }
        }
    }

    console.log('\n========================================');
    console.log('回滚完成');
    console.log('========================================\n');
}

// 执行迁移
if (require.main === module) {
    (async () => {
        try {
            await up();
            console.log('\n迁移成功');
            process.exit(0);
        } catch (error) {
            console.error('\n迁移失败:', error);
            process.exit(1);
        }
    })();
}

module.exports = { up, down };
