-- =====================================================
-- OpenSpec 变更提案：允许用户名重复，仅校验邮箱唯一性
-- 问题：商户用户名不能重复，但业务需求允许相同用户名
-- 解决方案：删除 username 字段的唯一约束
-- =====================================================

USE shopping_website_one;

SELECT '=== 步骤1: 检查当前索引状态 ===' AS 'step';

-- 查看 merchant_accounts 表的索引信息
SELECT
    INDEX_NAME,
    NON_UNIQUE,
    INDEX_TYPE,
    COLUMN_NAME
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_accounts'
ORDER BY INDEX_NAME;

SELECT '=== 步骤2: 删除 uk_username 唯一索引 ===' AS 'step';

-- 删除 uk_username 唯一索引（如果存在）
-- 注意：使用 DROP INDEX IF EXISTS 需要 MySQL 8.0+
-- 如果是 MySQL 5.7，需要先检查是否存在再删除

-- 方案A: MySQL 8.0+
-- DROP INDEX IF EXISTS uk_username ON merchant_accounts;

-- 方案B: 兼容 MySQL 5.7
BEGIN;
DECLARE index_exists INT DEFAULT 0;
SELECT COUNT(*) INTO index_exists
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_accounts'
  AND INDEX_NAME = 'uk_username';

IF index_exists > 0 THEN
    DROP INDEX uk_username ON merchant_accounts;
    SELECT '已删除 uk_username 索引' AS 'result';
ELSE
    SELECT 'uk_username 索引不存在，无需删除' AS 'result';
END IF;
COMMIT;

SELECT '=== 步骤3: 验证修改结果 ===' AS 'step';

-- 再次查看索引信息，确认 uk_username 已删除
SELECT
    INDEX_NAME,
    NON_UNIQUE,
    INDEX_TYPE,
    COLUMN_NAME
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_accounts'
ORDER BY INDEX_NAME;

-- 尝试插入相同用户名的测试数据
SELECT '=== 步骤4: 测试允许相同用户名 ===' AS 'step';

-- 如果没有同名数据，可以测试插入
-- 注意：邮箱必须唯一
/*
INSERT INTO merchant_accounts (username, email, password, created_at, updated_at)
VALUES ('test_user', 'test_unique@example.com', 'hashed_password', NOW(), NOW());

INSERT INTO merchant_accounts (username, email, password, created_at, updated_at)
VALUES ('test_user', 'test_another@example.com', 'hashed_password', NOW(), NOW());
*/

SELECT '测试完成。请使用后端 API 创建商户账户验证修改是否生效。' AS 'message';
SELECT '注意：确保后端服务已重启以加载最新代码。' AS 'note';
