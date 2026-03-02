/**
 * 数据库迁移 - 添加店铺营业信息字段
 *
 * 功能：为 merchant_shops 表添加 status、notice、operating_hours 字段
 *
 * 使用方法：
 *   1. 确保 MySQL 服务器正在运行
 *   2. 执行此脚本: node run-migration-shop-fields.js
 */

const mysql = require('mysql2/promise');
require('dotenv').config();

// 数据库配置
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'shopping_website_one'
};

// SQL 迁移语句
const migrationSql = `
-- 检查并添加字段
-- 1. status 字段 (店铺状态: 0-营业中, 1-已打烊)
ALTER TABLE merchant_shops
ADD COLUMN IF NOT EXISTS status TINYINT(1) DEFAULT 0 COMMENT '店铺状态: 0-营业中, 1-已打烊' AFTER address_detail;

-- 2. notice 字段 (店铺公告)
ALTER TABLE merchant_shops
ADD COLUMN IF NOT EXISTS notice TEXT NULL COMMENT '店铺公告' AFTER status;

-- 3. operating_hours 字段 (营业时间，JSON格式)
ALTER TABLE merchant_shops
ADD COLUMN IF NOT EXISTS operating_hours JSON NULL COMMENT '营业时间配置，JSON数组格式' AFTER notice;

-- 为字段添加索引（可选）
-- ALTER TABLE merchant_shops
-- ADD INDEX idx_shop_status (status);
`;

async function runMigration() {
    let connection;

    console.log('='.repeat(60));
    console.log('店铺营业信息字段迁移脚本');
    console.log('='.repeat(60));
    console.log('\n当前配置:');
    console.log(`  数据库主机: ${dbConfig.host}`);
    console.log(`  数据库名称: ${dbConfig.database}`);

    try {
        // 连接数据库
        console.log('\n正在连接数据库...');
        connection = await mysql.createConnection(dbConfig);
        console.log('数据库连接成功');

        // 检查表是否存在
        const [tables] = await connection.query(
            "SHOW TABLES LIKE 'merchant_shops'"
        );
        if (tables.length === 0) {
            throw new Error('merchant_shops 表不存在，请先执行基础迁移');
        }

        // 检查字段是否已存在
        const [statusColumns] = await connection.query(
            "SHOW COLUMNS FROM merchant_shops LIKE 'status'"
        );

        if (statusColumns.length > 0) {
            console.log('\n字段已存在，跳过迁移');
            console.log('  - status 字段: 已存在');
        } else {
            console.log('\n正在执行迁移...');

            // 执行迁移语句
            // MySQL 不支持 IF NOT EXISTS 语法，需要逐条处理
            try {
                await connection.query(`
                    ALTER TABLE merchant_shops
                    ADD COLUMN status TINYINT(1) DEFAULT 0 COMMENT '店铺状态: 0-营业中, 1-已打烊' AFTER address_detail
                `);
                console.log('  ✓ status 字段添加成功');
            } catch (err) {
                if (err.code === 'ER_DUP_FIELDNAME') {
                    console.log('  - status 字段已存在');
                } else {
                    throw err;
                }
            }

            try {
                await connection.query(`
                    ALTER TABLE merchant_shops
                    ADD COLUMN notice TEXT NULL COMMENT '店铺公告' AFTER status
                `);
                console.log('  ✓ notice 字段添加成功');
            } catch (err) {
                if (err.code === 'ER_DUP_FIELDNAME') {
                    console.log('  - notice 字段已存在');
                } else {
                    throw err;
                }
            }

            try {
                await connection.query(`
                    ALTER TABLE merchant_shops
                    ADD COLUMN operating_hours JSON NULL COMMENT '营业时间配置' AFTER notice
                `);
                console.log('  ✓ operating_hours 字段添加成功');
            } catch (err) {
                if (err.code === 'ER_DUP_FIELDNAME') {
                    console.log('  - operating_hours 字段已存在');
                } else {
                    throw err;
                }
            }

            console.log('\n迁移完成！');
        }

        // 显示当前表结构
        console.log('\n当前 merchant_shops 表结构:');
        const [columns] = await connection.query(
            "SHOW COLUMNS FROM merchant_shops"
        );
        columns.forEach(col => {
            console.log(`  ${col.Field}: ${col.Type} ${col.Default ? 'DEFAULT ' + col.Default : ''}`);
        });

    } catch (error) {
        console.error('\n迁移失败:', error.message);
        if (error.code === 'ECONNREFUSED') {
            console.log('请检查数据库服务器是否运行');
        } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
            console.log('请检查数据库用户名和密码配置');
        }
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
            console.log('\n数据库连接已关闭');
        }
    }
}

// 主入口
runMigration().catch(error => {
    console.error('\n未处理的错误:', error.message);
    process.exit(1);
});
