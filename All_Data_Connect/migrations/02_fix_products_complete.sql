-- =====================================================
-- 商品模块数据库迁移脚本（完整版）
-- 功能：创建分类表 + 修复商品状态字段
-- =====================================================

-- 警告：执行前请备份数据库！

-- =====================================================
-- 步骤1：创建分类表（如果不存在）
-- =====================================================

CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL COMMENT '分类名称',
    parent_id INT DEFAULT 0 COMMENT '父分类ID，0表示一级分类',
    sort_order INT DEFAULT 0 COMMENT '排序序号',
    status ENUM('active', 'inactive') DEFAULT 'active' COMMENT '状态',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_parent_id (parent_id),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='商品分类表';

-- =====================================================
-- 步骤2：修改 products.status 字段类型
-- =====================================================

ALTER TABLE products
MODIFY COLUMN status VARCHAR(20) NOT NULL DEFAULT '在售' COMMENT '商品状态：在售/下架/售罄';

-- =====================================================
-- 步骤3：更新现有商品数据（英文转中文）
-- =====================================================

UPDATE products SET status = '在售' WHERE status = 'active';
UPDATE products SET status = '售罄' WHERE status = 'sold_out';
UPDATE products SET status = '下架' WHERE status = 'inactive';

-- =====================================================
-- 步骤4：插入京东风格分类体系
-- =====================================================

-- 一级分类
INSERT INTO categories (id, name, parent_id, sort_order) VALUES
(1, '家用电器', 0, 1),
(2, '手机通讯', 0, 2),
(3, '电脑办公', 0, 3),
(4, '服饰鞋包', 0, 4),
(5, '家居日用', 0, 5),
(6, '母婴玩具', 0, 6),
(7, '美妆个护', 0, 7),
(8, '食品生鲜', 0, 8),
(9, '汽车用品', 0, 9),
(10, '图书音像', 0, 10);

-- 二级分类 - 家用电器
INSERT INTO categories (name, parent_id, sort_order) VALUES
('电视', 1, 1),
('空调', 1, 2),
('冰箱', 1, 3),
('洗衣机', 1, 4),
('厨房电器', 1, 5),
('生活电器', 1, 6);

-- 二级分类 - 手机通讯
INSERT INTO categories (name, parent_id, sort_order) VALUES
('手机', 2, 1),
('手机配件', 2, 2),
('运营商', 2, 3);

-- 二级分类 - 电脑办公
INSERT INTO categories (name, parent_id, sort_order) VALUES
('电脑', 3, 1),
('平板', 3, 2),
('办公设备', 3, 3),
('网络产品', 3, 4);

-- 二级分类 - 服饰鞋包
INSERT INTO categories (name, parent_id, sort_order) VALUES
('男装', 4, 1),
('女装', 4, 2),
('童装', 4, 3),
('鞋靴', 4, 4),
('箱包皮具', 4, 5);

-- 二级分类 - 家居日用
INSERT INTO categories (name, parent_id, sort_order) VALUES
('家纺', 5, 1),
('厨具', 5, 2),
('清洁', 5, 3),
('居家装饰', 5, 4);

-- 二级分类 - 母婴玩具
INSERT INTO categories (name, parent_id, sort_order) VALUES
('奶粉', 6, 1),
('尿裤湿巾', 6, 2),
('玩具车床', 6, 3),
('孕妈专区', 6, 4);

-- 二级分类 - 美妆个护
INSERT INTO categories (name, parent_id, sort_order) VALUES
('面部护肤', 7, 1),
('彩妆香水', 7, 2),
('个人护理', 7, 3),
('口腔护理', 7, 4);

-- 二级分类 - 食品生鲜
INSERT INTO categories (name, parent_id, sort_order) VALUES
('休闲食品', 8, 1),
('粮油调味', 8, 2),
('生鲜食品', 8, 3),
('饮料酒水', 8, 4);

-- 二级分类 - 汽车用品
INSERT INTO categories (name, parent_id, sort_order) VALUES
('车载电子', 9, 1),
('维修保养', 9, 2),
('装饰美容', 9, 3);

-- 二级分类 - 图书音像
INSERT INTO categories (name, parent_id, sort_order) VALUES
('图书', 10, 1),
('音像制品', 10, 2),
('电子书', 10, 3);

-- =====================================================
-- 步骤5：验证结果
-- =====================================================

-- 查看商品状态分布
SELECT
    status AS '商品状态',
    COUNT(*) AS '商品数量'
FROM products
GROUP BY status;

-- 查看分类数量
SELECT
    CASE WHEN parent_id = 0 THEN name ELSE CONCAT('  └─ ', name) END AS '分类名称',
    parent_id AS '父分类'
FROM categories
ORDER BY parent_id, sort_order;

-- 查看一级分类数量
SELECT COUNT(*) AS '一级分类数量' FROM categories WHERE parent_id = 0;
SELECT COUNT(*) AS '二级分类数量' FROM categories WHERE parent_id > 0;
