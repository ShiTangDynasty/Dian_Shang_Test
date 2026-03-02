/**
 * 评价记录表迁移脚本
 * 创建 review 表用于记录商品评价
 */

const { query } = require('../config/database');

async function up() {
    console.log('创建评价记录表...');

    const sql = `
        CREATE TABLE IF NOT EXISTS review (
            id INT PRIMARY KEY AUTO_INCREMENT,
            product_id INT NOT NULL COMMENT '商品ID',
            user_id INT COMMENT '用户ID',
            order_id INT COMMENT '订单ID',
            rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5) COMMENT '评分 1-5星',
            content TEXT COMMENT '评价内容',
            images JSON COMMENT '评价图片JSON数组',
            reply_content TEXT COMMENT '商家回复内容',
            replied_at TIMESTAMP NULL COMMENT '回复时间',
            status TINYINT DEFAULT 1 COMMENT '状态 1-显示 0-隐藏',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_product (product_id),
            INDEX idx_product_status (product_id, status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `;

    await query(sql);
    console.log('评价记录表创建成功');
}

async function down() {
    console.log('删除评价记录表...');
    await query('DROP TABLE IF EXISTS review');
    console.log('评价记录表已删除');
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
