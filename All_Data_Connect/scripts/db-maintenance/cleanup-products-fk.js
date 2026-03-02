/**
 * 清理 products 表的旧外键约束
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

async function cleanup() {
    let connection;

    try {
        console.log('🔌 连接数据库...');
        connection = await mysql.createConnection(config);
        console.log('✅ 数据库连接成功\n');

        // 列出所有 products 表的外键
        console.log('📦 当前 products 表外键:');
        const [fkRows] = await connection.query(`
            SELECT CONSTRAINT_NAME, REFERENCED_TABLE_NAME
            FROM information_schema.KEY_COLUMN_USAGE
            WHERE TABLE_SCHEMA = 'shopping_website_one'
                AND TABLE_NAME = 'products'
                AND CONSTRAINT_NAME IS NOT NULL
                AND REFERENCED_TABLE_NAME IS NOT NULL
        `);
        fkRows.forEach(row => {
            console.log(`  - ${row.CONSTRAINT_NAME} -> ${row.REFERENCED_TABLE_NAME}`);
        });

        // 删除指向 merchants 表的旧外键
        console.log('\n📦 删除指向 merchants 表的旧外键...');
        const oldFk = ['products_ibfk_1', 'products_ibfk_2'];
        for (const fk of oldFk) {
            try {
                await connection.query(`ALTER TABLE \`products\` DROP FOREIGN KEY \`${fk}\``);
                console.log(`  ✅ 已删除 ${fk}`);
            } catch (e) {
                if (e.message.includes("Can't drop") || e.message.includes('Unknown')) {
                    console.log(`  ⚠️  ${fk} 不存在或已删除`);
                } else {
                    console.log(`  ❌  ${fk}: ${e.message.substring(0, 40)}`);
                }
            }
        }

        // 验证
        console.log('\n📦 清理后 products 表外键:');
        const [cleanedFk] = await connection.query(`
            SELECT CONSTRAINT_NAME, REFERENCED_TABLE_NAME
            FROM information_schema.KEY_COLUMN_USAGE
            WHERE TABLE_SCHEMA = 'shopping_website_one'
                AND TABLE_NAME = 'products'
                AND CONSTRAINT_NAME IS NOT NULL
                AND REFERENCED_TABLE_NAME IS NOT NULL
        `);
        cleanedFk.forEach(row => {
            console.log(`  - ${row.CONSTRAINT_NAME} -> ${row.REFERENCED_TABLE_NAME}`);
        });

        console.log('\n✅ 清理完成！');

    } catch (error) {
        console.error('\n❌ 清理失败:', error.message);
    } finally {
        if (connection) {
            await connection.end();
            console.log('🔌 数据库连接已关闭');
        }
    }
}

cleanup();
