-- 迁移：为 categories 表添加 icon 列
-- 因为现有表可能缺少该列

USE shopping_website_one;

-- 步骤1: 添加 icon 列（如果不存在）
ALTER TABLE categories
ADD COLUMN icon TEXT NULL COMMENT '分类图标（Emoji或Base64图片URL）' AFTER parent_id;

-- 步骤2: 为没有图标的分类设置默认值
UPDATE categories
SET icon = '📦'
WHERE icon IS NULL;

-- 验证修改
-- DESCRIBE categories;
