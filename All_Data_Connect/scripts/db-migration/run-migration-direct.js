/**
 * 直接执行迁移SQL
 */
const mysql = require('mysql2/promise');
require('dotenv').config();

async function runMigration() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'shopping_website_one',
        multipleStatements: true
    });

    console.log('检查 merchants 表数据...\n');

    // 先查看 merchants 表数据
    const [merchants] = await connection.query('SELECT id, username, email, shop_name FROM merchants');
    console.log('merchants 表数据:');
    merchants.forEach(m => console.log(`  ID=${m.id}, 用户名=${m.username}, 邮箱=${m.email}, 店铺名=${m.shop_name}`));

    console.log('\n检查 merchant_accounts 表...');
    const [accounts] = await connection.query('SELECT * FROM merchant_accounts');
    console.log(`merchant_accounts 表记录数: ${accounts.length}`);

    console.log('\n检查 merchant_shops 表...');
    const [shops] = await connection.query('SELECT * FROM merchant_shops');
    console.log(`merchant_shops 表记录数: ${shops.length}`);

    // 如果数据为空，执行迁移
    if (accounts.length === 0 && merchants.length > 0) {
        console.log('\n开始迁移数据到 merchant_accounts...');

        await connection.query(`
            INSERT INTO merchant_accounts (
                merchant_id, username, email, password, avatar, status, created_at, updated_at
            )
            SELECT
                id AS merchant_id,
                username,
                email,
                COALESCE(password, '') AS password,
                merchant_avatar AS avatar,
                COALESCE(status, 'active') AS status,
                COALESCE(created_at, NOW()) AS created_at,
                COALESCE(updated_at, NOW()) AS updated_at
            FROM merchants
            WHERE id IS NOT NULL
        `);
        console.log('✓ merchant_accounts 数据迁移完成');

        console.log('\n开始迁移数据到 merchant_shops...');

        await connection.query(`
            INSERT INTO merchant_shops (
                merchant_id, shop_name, logo, description, contact_name, contact_phone, contact_email,
                phone, province, province_code, city, city_code, district, district_code, address_detail,
                rating, followers_count, created_at, updated_at
            )
            SELECT
                id AS merchant_id,
                COALESCE(shop_name, username) AS shop_name,
                shop_logo AS logo,
                shop_description AS description,
                contact_name,
                contact_phone,
                contact_email,
                phone,
                province,
                province_code,
                city,
                city_code,
                district,
                district_code,
                address_detail,
                COALESCE(rating, 0.00) AS rating,
                COALESCE(followers_count, 0) AS followers_count,
                COALESCE(created_at, NOW()) AS created_at,
                COALESCE(updated_at, NOW()) AS updated_at
            FROM merchants
            WHERE id IS NOT NULL
        `);
        console.log('✓ merchant_shops 数据迁移完成');
    }

    // 最终验证
    console.log('\n=== 最终验证 ===');

    const [finalAccounts] = await connection.query('SELECT COUNT(*) as count FROM merchant_accounts');
    const [finalShops] = await connection.query('SELECT COUNT(*) as count FROM merchant_shops');
    const [finalMerchants] = await connection.query('SELECT COUNT(*) as count FROM merchants');

    console.log(`merchants 表:      ${finalMerchants[0].count} 条记录`);
    console.log(`merchant_accounts: ${finalAccounts[0].count} 条记录`);
    console.log(`merchant_shops:    ${finalShops[0].count} 条记录`);

    if (finalMerchants[0].count === finalAccounts[0].count && finalMerchants[0].count === finalShops[0].count) {
        console.log('\n✓ 数据一致性检查通过');
    }

    // 显示样例数据
    console.log('\nmerchant_accounts 样例数据:');
    const [sampleAccounts] = await connection.query('SELECT id, merchant_id, username, email, status FROM merchant_accounts LIMIT 3');
    sampleAccounts.forEach(row => {
        console.log(`  ID=${row.id}, 商户ID=${row.merchant_id}, 用户名=${row.username}, 邮箱=${row.email}, 状态=${row.status}`);
    });

    console.log('\nmerchant_shops 样例数据:');
    const [sampleShops] = await connection.query('SELECT id, merchant_id, shop_name, contact_name, rating FROM merchant_shops LIMIT 3');
    sampleShops.forEach(row => {
        console.log(`  ID=${row.id}, 商户ID=${row.merchant_id}, 店铺名=${row.shop_name}, 联系人=${row.contact_name}, 评分=${row.rating}`);
    });

    await connection.end();
    console.log('\n数据库连接已关闭');
}

runMigration().catch(console.error);
