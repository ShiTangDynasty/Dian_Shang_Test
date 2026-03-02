/**
 * 数据库迁移脚本：修改 merchant_accounts 表结构
 * 将 merchant_id 字段改为允许 NULL 值
 */

const mysql = require('mysql2/promise');
require('dotenv').config();

async function migrate() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'shopping_website_one'
    });

    try {
        console.log('开始执行迁移...');

        // 检查当前表结构
        const [columns] = await connection.query("DESCRIBE merchant_accounts;");
        console.log('当前 merchant_accounts 表结构:');
        columns.forEach(col => {
            console.log(`  - ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : 'NULL'} ${col.Default || ''}`);
        });

        // 检查 merchant_id 字段
        const merchantIdColumn = columns.find(col => col.Field === 'merchant_id');
        if (merchantIdColumn) {
            console.log('\n发现 merchant_id 字段，修改为允许 NULL...');

            await connection.query("ALTER TABLE merchant_accounts MODIFY merchant_id INT NULL;");
            console.log('修改成功！merchant_id 字段现在允许 NULL 值');
        } else {
            console.log('\nmerchant_id 字段不存在，无需修改');
        }

        // 验证修改后的表结构
        const [newColumns] = await connection.query("DESCRIBE merchant_accounts;");
        console.log('\n修改后的 merchant_accounts 表结构:');
        newColumns.forEach(col => {
            console.log(`  - ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : 'NULL'} ${col.Default || ''}`);
        });

        console.log('\n迁移完成！');
    } catch (error) {
        console.error('迁移失败:', error.message);
        throw error;
    } finally {
        await connection.end();
    }
}

migrate().catch(console.error);
