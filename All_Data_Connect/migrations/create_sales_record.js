/**
 * 销量记录表迁移脚本
 * 创建 sales_record 表用于记录商品销量
 */

const { query } = require('../config/database');

async function up() {
    console.log('创建销量记录表...');

    const sql = `
        CREATE TABLE IF NOT EXISTS sales_record (
            id INT PRIMARY KEY AUTO_INCREMENT,
            product_id INT NOT NULL,
            quantity INT NOT NULL DEFAULT 1 COMMENT '销售数量',
            sale_date DATE NOT NULL COMMENT '销售日期',
            order_id INT COMMENT '关联订单ID',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_product_date (product_id, sale_date),
            INDEX idx_product (product_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `;

    await query(sql);
    console.log('销量记录表创建成功');
}

async function down() {
    console.log('删除销量记录表...');
    await query('DROP TABLE IF EXISTS sales_record');
    console.log('销量记录表已删除');
}

// 执行迁移
if (require.main === module) {
    (async () => {
        try {
            await up();
            console.log('迁移完成');
            process.exit(0);
        } catch (error) {
            console.error('迁移失败:', error);
            process.exit(1);
        }
    })();
}

module.exports = { up, down };
