-- =====================================================
-- 商品SKU表结构
-- 用于存储商品规格组合（SKU）
-- =====================================================

-- 检查并创建product_skus表
CREATE TABLE IF NOT EXISTS product_skus (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL COMMENT '商品ID',
    sku_name VARCHAR(200) DEFAULT NULL COMMENT 'SKU名称（如：红色 L码）',
    sku_specs JSON DEFAULT NULL COMMENT '规格属性（JSON：{"颜色":"红色","尺寸":"L"}）',
    price DECIMAL(10, 2) NOT NULL COMMENT 'SKU售价',
    original_price DECIMAL(10, 2) DEFAULT NULL COMMENT 'SKU原价',
    stock INT DEFAULT 0 COMMENT 'SKU库存',
    barcode VARCHAR(100) DEFAULT NULL COMMENT 'SKU条码',
    sku_image VARCHAR(500) DEFAULT NULL COMMENT 'SKU主图URL',
    status VARCHAR(20) NOT NULL DEFAULT '在售' COMMENT 'SKU状态：在售/下架',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    INDEX idx_product_id (product_id),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='商品SKU表';
