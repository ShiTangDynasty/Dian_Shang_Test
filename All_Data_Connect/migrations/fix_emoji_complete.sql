-- 完整迁移：修复 emoji 存储问题
-- 按顺序执行以下所有步骤

USE shopping_website_one;

-- ============================================
-- 步骤1: 设置数据库默认字符集
-- ============================================
ALTER DATABASE shopping_website_one
    CHARACTER SET = utf8mb4
    COLLATE = utf8mb4_unicode_ci;

-- ============================================
-- 步骤2: 删除现有的 icon 列（如果有的话）
-- ============================================
ALTER TABLE categories DROP COLUMN IF EXISTS icon;

-- ============================================
-- 步骤3: 重新添加 icon 列，使用正确的字符集
-- ============================================
ALTER TABLE categories
    ADD COLUMN icon TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
    NULL COMMENT '分类图标（Emoji或Base64图片URL）' AFTER parent_id;

-- ============================================
-- 步骤4: 设置默认图标
-- ============================================
UPDATE categories SET icon = '📦' WHERE icon IS NULL;

-- ============================================
-- 验证结果（可忽略）
-- ============================================
-- SHOW FULL COLUMNS FROM categories;
-- SHOW TABLE STATUS LIKE 'categories';
-- SELECT id, name, icon FROM categories;
