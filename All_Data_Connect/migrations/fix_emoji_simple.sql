-- 修复 emoji 存储问题 - 简单版
-- 请按顺序逐条复制到 MySQL 执行

-- 第1条：设置数据库字符集
ALTER DATABASE shopping_website_one CHARACTER SET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- 第2条：修改 categories 表字符集
ALTER TABLE categories CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 第3条：删除 icon 列（如果存在的话）
ALTER TABLE categories DROP COLUMN icon;

-- 第4条：重新添加带正确字符集的 icon 列
ALTER TABLE categories ADD COLUMN icon TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL COMMENT '分类图标' AFTER parent_id;

-- 第5条：设置默认图标
UPDATE categories SET icon = '📦' WHERE icon IS NULL;

-- 第6条：验证结果
-- SELECT id, name, icon FROM categories;
