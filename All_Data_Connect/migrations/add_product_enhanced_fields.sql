-- =====================================================
-- 商品表增强字段
-- 添加品牌、产地、条码、重量、体积、详情图片等字段
-- =====================================================

-- 检查并添加 brand 字段
ALTER TABLE products
ADD COLUMN IF NOT EXISTS brand VARCHAR(100) DEFAULT NULL COMMENT '品牌' AFTER description;

-- 检查并添加 origin 字段
ALTER TABLE products
ADD COLUMN IF NOT EXISTS origin VARCHAR(100) DEFAULT NULL COMMENT '产地/发货地' AFTER brand;

-- 检查并添加 barcode 字段
ALTER TABLE products
ADD COLUMN IF NOT EXISTS barcode VARCHAR(100) DEFAULT NULL COMMENT '商品条码' AFTER origin;

-- 检查并添加 weight 字段
ALTER TABLE products
ADD COLUMN IF NOT EXISTS weight DECIMAL(10, 3) DEFAULT NULL COMMENT '重量(kg)' AFTER barcode;

-- 检查并添加 volume 字段
ALTER TABLE products
ADD COLUMN IF NOT EXISTS volume DECIMAL(10, 4) DEFAULT NULL COMMENT '体积(m³)' AFTER weight;

-- 检查并添加 detail_images 字段
ALTER TABLE products
ADD COLUMN IF NOT EXISTS detail_images JSON DEFAULT NULL COMMENT '商品详情图片(JSON数组)' AFTER volume;

-- 检查并添加 express_template 字段（快递模板）
ALTER TABLE products
ADD COLUMN IF NOT EXISTS express_template VARCHAR(100) DEFAULT NULL COMMENT '快递模板' AFTER detail_images;

-- 检查并添加 if_free_shipping 字段（是否包邮）
ALTER TABLE products
ADD COLUMN IF NOT EXISTS if_free_shipping TINYINT(1) DEFAULT 0 COMMENT '是否包邮(0否/1是)' AFTER express_template;
