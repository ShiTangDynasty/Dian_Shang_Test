-- 迁移：修复 emoji 存储问题
-- 将数据库、表、连接都改为 utf8mb4 以支持 4 字节 Unicode（emoji）

USE shopping_website_one;

-- 步骤1: 设置数据库字符集
ALTER DATABASE shopping_website_one CHARACTER SET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- 步骤2: 修改表的字符集（这可能需要一些时间，如果表很大）
ALTER TABLE categories CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 步骤3: 确保 icon 列的排序规则正确
ALTER TABLE categories
MODIFY COLUMN icon TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL COMMENT '分类图标（Emoji或Base64图片URL）';

-- 验证修改
-- SHOW FULL COLUMNS FROM categories LIKE 'icon';
-- SHOW TABLE STATUS LIKE 'categories';
