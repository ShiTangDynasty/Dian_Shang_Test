/**
 * 检查数据库表结构
 */
const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkTables() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'shopping_website_one'
    });

    console.log('\n=== merchants 表结构 ===');
    const [merchantsCols] = await connection.query('DESCRIBE merchants');
    merchantsCols.forEach(col => {
        console.log(`  ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : ''} ${col.Key ? `(${col.Key})` : ''}`);
    });

    console.log('\n=== merchant_accounts 表结构 ===');
    const [accountsCols] = await connection.query('DESCRIBE merchant_accounts');
    accountsCols.forEach(col => {
        console.log(`  ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : ''} ${col.Key ? `(${col.Key})` : ''}`);
    });

    console.log('\n=== merchant_shops 表结构 ===');
    const [shopsCols] = await connection.query('DESCRIBE merchant_shops');
    shopsCols.forEach(col => {
        console.log(`  ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : ''} ${col.Key ? `(${col.Key})` : ''}`);
    });

    await connection.end();
}

checkTables().catch(console.error);
