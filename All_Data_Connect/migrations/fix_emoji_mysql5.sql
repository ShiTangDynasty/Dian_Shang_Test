-- 完整迁移：修复 emoji 存储问题（MySQL 5.x 兼容版）
-- 按顺序执行以下所有步骤

USE shopping_website_one;

-- ============================================
-- 步骤1: 设置数据库默认字符集
-- ============================================
ALTER DATABASE shopping_website_one
    CHARACTER SET = utf8mb4
    COLLATE = utf8mb4_unicode_ci;

-- ============================================
-- 步骤2: 修改表的字符集（MySQL 5.x 语法）
-- ============================================
ALTER TABLE categories
    CONVERT TO CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

-- ============================================
-- 步骤3: 先检查 icon 列是否存在，如果存在则修改属性，如果不存在则添加
-- ============================================
-- 检查列是否存在的存储过程
DROP PROCEDURE IF EXISTS alter_icon_column;

DELIMITER //

CREATE PROCEDURE alter_icon_column()
BEGIN
    -- 检查列是否存在
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = 'shopping_website_one'
        AND TABLE_NAME = 'categories'
        AND COLUMN_NAME = 'icon'
    ) THEN
        -- 如果不存在，添加列
        ALTER TABLE categories
            ADD COLUMN icon TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
            NULL COMMENT '分类图标（Emoji或Base64图片URL）' AFTER parent_id;
    ELSE
        -- 如果存在，修改列
        ALTER TABLE categories
            MODIFY COLUMN icon TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
            NULL COMMENT '分类图标（Emoji或Base64图片URL）';
    END IF;
END //

DELIMITER ;

-- 执行存储过程
CALL alter_icon_column();

-- 删除存储过程
DROP PROCEDURE IF EXISTS alter_icon_column;

-- ============================================
-- 步骤4: 设置默认图标
-- ============================================
UPDATE categories SET icon = '📦' WHERE icon IS NULL OR icon = '';

-- ============================================
-- 步骤5: 清理可能的空值
-- ============================================
UPDATE categories SET icon = '📦' WHERE icon IS NULL;
