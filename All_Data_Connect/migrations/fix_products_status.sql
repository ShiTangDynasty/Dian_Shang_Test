-- =====================================================
-- 商品状态字段数据库迁移脚本
-- 解决错误 1265: Data truncated for column 'status'
-- =====================================================

-- 警告：执行前请备份数据库！

-- 方法1：将 ENUM 类型改为 VARCHAR 类型（推荐）
-- 这种方式更灵活，可以存储任意状态值

ALTER TABLE products
MODIFY COLUMN status VARCHAR(20) NOT NULL DEFAULT '在售' COMMENT '商品状态：在售/下架/售罄';

-- 如果原来的 ENUM 定义没有 COMMENT，可以添加：
COMMENT ON COLUMN products.status IS '商品状态：在售/下架/售罄';

-- =====================================================
-- 执行以下 SQL 更新现有数据
-- 将英文状态值转换为中文
-- =====================================================

UPDATE products SET status = '在售' WHERE status = 'on_sale';
UPDATE products SET status = '下架' WHERE status = 'off_sale';
UPDATE products SET status = '售罄' WHERE status = 'sold_out';

-- 验证数据转换结果
SELECT
    status AS '商品状态',
    COUNT(*) AS '商品数量'
FROM products
GROUP BY status;

-- =====================================================
-- 可选：创建分类表（如果需要存储完整分类体系）
-- =====================================================

-- CREATE TABLE IF NOT EXISTS categories (
--     id INT PRIMARY KEY AUTO_INCREMENT,
--     name VARCHAR(50) NOT NULL COMMENT '分类名称',
--     parent_id INT DEFAULT 0 COMMENT '父分类ID，0表示一级分类',
--     sort_order INT DEFAULT 0 COMMENT '排序序号',
--     status ENUM('active', 'inactive') DEFAULT 'active',
--     created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
--     updated_at DATETIME ON UPDATE CURRENT_TIMESTAMP,
--     INDEX idx_parent_id (parent_id),
--     INDEX idx_status (status)
-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='商品分类表';
