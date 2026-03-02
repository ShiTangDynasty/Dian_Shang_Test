/**
 * 清理之前创建的表（用于重新运行迁移）
 */
const mysql = require('mysql2/promise');
require('dotenv').config();

async function dropTables() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'shopping_website_one'
    });

    console.log('正在删除之前创建的表...\n');

    try {
        // 删除外键约束和表
        await connection.query('SET FOREIGN_KEY_CHECKS = 0');
        await connection.query('DROP TABLE IF EXISTS `merchant_accounts`');
        console.log('✓ 已删除 merchant_accounts 表');
        await connection.query('DROP TABLE IF EXISTS `merchant_shops`');
        console.log('✓ 已删除 merchant_shops 表');
        await connection.query('SET FOREIGN_KEY_CHECKS = 1');

        console.log('\n表清理完成，可以重新运行迁移脚本。');
    } catch (error) {
        console.error('删除表时出错:', error.message);
    }

    await connection.end();
}

dropTables().catch(console.error);
