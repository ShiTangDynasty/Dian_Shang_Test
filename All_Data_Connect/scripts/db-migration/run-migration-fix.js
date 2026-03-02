/**
 * 修复迁移 - 重建 products 表外键
 */

const mysql = require('mysql2/promise');
require('dotenv').config();

const config = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'shopping_website_one'
};

async function runFix() {
    let connection;

    try {
        console.log('🔌 连接数据库...');
        connection = await mysql.createConnection(config);
        console.log('✅ 数据库连接成功\n');

        // 步骤1: 删除 products 表的旧外键约束
        console.log('📦 步骤1: 删除 products 表的旧外键约束...');
        try {
            await connection.query("ALTER TABLE `products` DROP FOREIGN KEY `fk_product_merchant`");
            console.log('  ✅ 已删除 fk_product_merchant');
        } catch (e) {
            if (e.message.includes("Can't drop") || e.message.includes('Unknown')) {
                console.log('  ⚠️  外键不存在或已删除');
            } else {
                console.log('  ⚠️  ', e.message.substring(0, 50));
            }
        }

        // 步骤2: 删除旧索引
        console.log('📦 步骤2: 删除旧索引...');
        try {
            await connection.query("ALTER TABLE `products` DROP INDEX `idx_merchant_id`");
            console.log('  ✅ 已删除 idx_merchant_id');
        } catch (e) {
            console.log('  ⚠️  ', e.message.substring(0, 50));
        }

        // 步骤3: 重新添加索引
        console.log('📦 步骤3: 重新添加索引...');
        await connection.query("ALTER TABLE `products` ADD INDEX `idx_merchant_id` (`merchant_id`)");
        console.log('  ✅ 已添加 idx_merchant_id');

        // 步骤4: 添加新的外键约束
        console.log('📦 步骤4: 添加新的外键约束...');
        try {
            await connection.query(
                "ALTER TABLE `products` ADD CONSTRAINT `fk_product_account` " +
                "FOREIGN KEY (`merchant_id`) REFERENCES `merchant_accounts`(`id`) ON DELETE CASCADE"
            );
            console.log('  ✅ 已添加 fk_product_account');
        } catch (e) {
            if (e.message.includes('already exists')) {
                console.log('  ⚠️  外键已存在');
            } else {
                throw e;
            }
        }

        // 验证
        console.log('\n📦 验证外键约束...');
        const [rows] = await connection.query(`
            SELECT
                TABLE_NAME,
                COLUMN_NAME,
                CONSTRAINT_NAME,
                REFERENCED_TABLE_NAME,
                REFERENCED_COLUMN_NAME
            FROM information_schema.KEY_COLUMN_USAGE
            WHERE TABLE_SCHEMA = 'shopping_website_one'
                AND TABLE_NAME = 'products'
                AND CONSTRAINT_NAME LIKE '%fk_%'
        `);
        console.log('  Products 表外键:');
        rows.forEach(row => {
            console.log(`    ${row.CONSTRAINT_NAME}: ${row.COLUMN_NAME} -> ${row.REFERENCED_TABLE_NAME}.${row.REFERENCED_COLUMN_NAME}`);
        });

        // 验证 merchants 表是否已删除
        const [tables] = await connection.query("SHOW TABLES LIKE 'merchants'");
        if (tables.length === 0) {
            console.log('\n✅ merchants 表已成功删除！');
        } else {
            console.log('\n⚠️  merchants 表仍存在，需要手动删除');
        }

        console.log('\n✅ 修复完成！');

    } catch (error) {
        console.error('\n❌ 修复失败:', error.message);
    } finally {
        if (connection) {
            await connection.end();
            console.log('🔌 数据库连接已关闭');
        }
    }
}

runFix();
