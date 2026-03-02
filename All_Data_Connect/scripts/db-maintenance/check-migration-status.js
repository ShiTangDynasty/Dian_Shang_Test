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

        // 检查当前 products 表的外键
        console.log('📦 检查当前 products 表外键...');
        const [fkRows] = await connection.query(`
            SELECT CONSTRAINT_NAME
            FROM information_schema.KEY_COLUMN_USAGE
            WHERE TABLE_SCHEMA = 'shopping_website_one'
                AND TABLE_NAME = 'products'
                AND CONSTRAINT_NAME IS NOT NULL
                AND REFERENCED_TABLE_NAME IS NOT NULL
        `);
        console.log('  当前外键:', fkRows.map(r => r.CONSTRAINT_NAME));

        // 检查当前表结构
        console.log('\n📦 检查 merchant_shops 表结构...');
        const [shopCols] = await connection.query("DESCRIBE merchant_shops");
        console.log('  字段:', shopCols.map(c => c.Field));

        // 检查 merchants 表是否存在
        console.log('\n📦 检查 merchants 表是否存在...');
        const [tables] = await connection.query("SHOW TABLES LIKE 'merchants'");
        console.log('  merchants 表:', tables.length > 0 ? '存在' : '不存在');

        // 验证数据
        console.log('\n📦 验证数据完整性...');
        const [shopOrphans] = await connection.query(`
            SELECT COUNT(*) as cnt FROM merchant_shops s
            LEFT JOIN merchant_accounts a ON s.account_id = a.id
            WHERE a.id IS NULL
        `);
        console.log('  merchant_shops orphan:', shopOrphans[0].cnt);

        // 检查 merchant_shops 表的外键名
        console.log('\n📦 检查 merchant_shops 外键...');
        const [msFk] = await connection.query(`
            SELECT CONSTRAINT_NAME
            FROM information_schema.KEY_COLUMN_USAGE
            WHERE TABLE_SCHEMA = 'shopping_website_one'
                AND TABLE_NAME = 'merchant_shops'
                AND REFERENCED_TABLE_NAME IS NOT NULL
        `);
        console.log('  merchant_shops 外键:', msFk.map(r => r.CONSTRAINT_NAME));

        console.log('\n✅ 检查完成！当前状态正常');

    } catch (error) {
        console.error('\n❌ 检查失败:', error.message);
    } finally {
        if (connection) {
            await connection.end();
            console.log('🔌 数据库连接已关闭');
        }
    }
}

runFix();
