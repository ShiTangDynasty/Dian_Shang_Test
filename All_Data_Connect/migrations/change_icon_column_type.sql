-- 迁移：修改分类图标字段类型
-- 将 icon 字段从 VARCHAR(50) 改为 TEXT，以支持 Base64 图片存储

USE shopping_website_one;

-- 修改 icon 字段类型
ALTER TABLE categories
MODIFY COLUMN icon TEXT NULL COMMENT '分类图标（Emoji或Base64图片URL）';

-- 验证修改
-- DESCRIBE categories;
