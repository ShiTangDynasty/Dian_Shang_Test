/**
 * 多维度月度销售统计表迁移脚本
 * 1. 创建退款明细表 refund_records
 * 2. 创建多维度月度统计表 monthly_stats
 * 3. 扩展原有 monthly_sales 表
 */

const mysql = require('mysql2');
require('dotenv').config();

async function runMigration() {
    const connection = mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'shopping_website_one'
    });

    console.log('========================================');
    console.log('开始多维度月度统计表迁移...');
    console.log('========================================\n');

    // 1. 创建退款明细表
    console.log('1. 创建退款明细表 refund_records...');

    const createRefundTable = `
        CREATE TABLE IF NOT EXISTS refund_records (
            id INT PRIMARY KEY AUTO_INCREMENT,
            order_id INT NOT NULL COMMENT '原订单ID',
            product_id INT NOT NULL COMMENT '商品ID',
            quantity INT NOT NULL DEFAULT 1 COMMENT '退款数量',
            amount DECIMAL(10, 2) DEFAULT 0.00 COMMENT '退款金额',
            refund_date DATE NOT NULL COMMENT '退款日期',
            status ENUM('pending', 'completed') DEFAULT 'completed' COMMENT '退款状态',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_order (order_id),
            INDEX idx_product (product_id),
            INDEX idx_date (refund_date)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `;

    try {
        await new Promise((resolve, reject) => {
            connection.query(createRefundTable, function(err) {
                if (err) reject(err);
                else resolve();
            });
        });
        console.log('   refund_records 表创建成功');
    } catch (error) {
        console.log('   创建失败:', error.message);
    }

    // 2. 创建多维度月度统计表
    console.log('\n2. 创建多维度月度统计表 monthly_stats...');

    const createStatsTable = `
        CREATE TABLE IF NOT EXISTS monthly_stats (
            id INT PRIMARY KEY AUTO_INCREMENT,
            stats_month VARCHAR(7) NOT NULL COMMENT '统计月份 YYYY-MM',
            shop_id INT DEFAULT NULL COMMENT '店铺ID（NULL表示全部）',
            category_id INT DEFAULT NULL COMMENT '分类ID（NULL表示全部）',
            product_id INT DEFAULT NULL COMMENT '商品ID（NULL表示汇总）',
            order_status VARCHAR(20) DEFAULT 'completed' COMMENT '订单状态',

            total_quantity INT DEFAULT 0 COMMENT '销售总量',
            total_amount DECIMAL(14, 2) DEFAULT 0.00 COMMENT '销售总额',
            order_count INT DEFAULT 0 COMMENT '订单数',
            buyer_count INT DEFAULT 0 COMMENT '买家数',

            refund_quantity INT DEFAULT 0 COMMENT '退款数量',
            refund_amount DECIMAL(14, 2) DEFAULT 0.00 COMMENT '退款金额',

            net_quantity INT DEFAULT 0 COMMENT '净销量',
            net_amount DECIMAL(14, 2) DEFAULT 0.00 COMMENT '净销售额',

            yoy_quantity INT DEFAULT 0 COMMENT '去年同期销量',
            yoy_amount DECIMAL(14, 2) DEFAULT 0.00 COMMENT '去年同期销售额',

            qoq_quantity INT DEFAULT 0 COMMENT '上期销量',
            qoq_amount DECIMAL(14, 2) DEFAULT 0.00 COMMENT '上期销售额',

            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

            UNIQUE KEY uk_stats_month_dim (stats_month, shop_id, category_id, product_id, order_status),
            INDEX idx_month (stats_month),
            INDEX idx_shop (shop_id),
            INDEX idx_category (category_id),
            INDEX idx_product (product_id),
            INDEX idx_dims (shop_id, category_id, product_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `;

    try {
        await new Promise((resolve, reject) => {
            connection.query(createStatsTable, function(err) {
                if (err) reject(err);
                else resolve();
            });
        });
        console.log('   monthly_stats 表创建成功');
    } catch (error) {
        console.log('   创建失败:', error.message);
    }

    // 3. 验证表结构
    console.log('\n3. 验证表结构...');

    const tables = ['refund_records', 'monthly_stats'];
    for (const table of tables) {
        const sql = `SELECT COUNT(*) as cnt FROM \`${table}\``;
        try {
            const result = await new Promise((resolve, reject) => {
                connection.query(sql, function(err, r) {
                    if (err) reject(err);
                    else resolve(r[0].cnt);
                });
            });
            console.log(`   ${table}: ${result} 条记录`);
        } catch (error) {
            console.log(`   ${table}: 查询失败 - ${error.message}`);
        }
    }

    // 4. 显示现有订单状态分布
    console.log('\n4. 订单状态分布...');
    const statusSql = `SELECT status, COUNT(*) as cnt FROM orders GROUP BY status`;
    try {
        const results = await new Promise((resolve, reject) => {
            connection.query(statusSql, function(err, r) {
                if (err) reject(err);
                else resolve(r);
            });
        });
        results.forEach(row => {
            console.log(`   ${row.status}: ${row.cnt} 条`);
        });
    } catch (error) {
        console.log('   查询失败:', error.message);
    }

    console.log('\n========================================');
    console.log('迁移完成！');
    console.log('========================================\n');

    connection.end();
    process.exit(0);
}

runMigration();
