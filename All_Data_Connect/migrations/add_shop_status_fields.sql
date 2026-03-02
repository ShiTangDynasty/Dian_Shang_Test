-- 商户店铺表新增字段迁移脚本
-- 执行时间：2026-01-17
-- 功能：为 merchant_shops 表添加 status、notice、operating_hours 字段
-- 注意：此脚本兼容 MySQL 5.7/8.0+ 版本

USE shopping_website_one;

-- 步骤1：添加店铺状态字段 (0: 营业中, 1: 已打烊)
-- 检查字段是否已存在
SELECT IF(COUNT(*) > 0, '字段已存在', '需要添加') AS status_check
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_shops'
  AND COLUMN_NAME = 'status';

-- 添加店铺状态字段
ALTER TABLE merchant_shops
ADD COLUMN status TINYINT(1) DEFAULT 0 COMMENT '店铺状态（0: 营业中, 1: 已打烊）' AFTER followers_count;

-- 步骤2：添加店铺公告字段
-- 检查字段是否已存在
SELECT IF(COUNT(*) > 0, '字段已存在', '需要添加') AS notice_check
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_shops'
  AND COLUMN_NAME = 'notice';

-- 添加店铺公告字段
ALTER TABLE merchant_shops
ADD COLUMN notice TEXT DEFAULT NULL COMMENT '店铺公告内容' AFTER status;

-- 步骤3：添加营业时间字段（JSON格式）
-- 检查字段是否已存在
SELECT IF(COUNT(*) > 0, '字段已存在', '需要添加') AS operating_hours_check
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_shops'
  AND COLUMN_NAME = 'operating_hours';

-- 添加营业时间字段
ALTER TABLE merchant_shops
ADD COLUMN operating_hours JSON DEFAULT NULL COMMENT '营业时间（JSON数组格式）' AFTER notice;

-- 步骤4：添加索引以优化查询性能
-- 为状态字段添加索引（如果还没有）
SELECT IF(COUNT(*) > 0, '索引已存在', '需要添加') AS status_index_check
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_shops'
  AND INDEX_NAME = 'idx_status';

CREATE INDEX idx_status ON merchant_shops(status);

-- 验证新增的字段
SELECT COLUMN_NAME, COLUMN_TYPE, COLUMN_DEFAULT, COLUMN_COMMENT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_shops'
  AND COLUMN_NAME IN ('status', 'notice', 'operating_hours');

-- 验证表结构
DESCRIBE merchant_shops;
