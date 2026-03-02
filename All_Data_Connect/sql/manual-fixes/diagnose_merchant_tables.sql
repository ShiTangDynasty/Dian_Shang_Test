-- 检查商户相关表是否存在的诊断脚本
-- 执行时间：2026-01-14

USE shopping_website_one;

SELECT '=== 检查数据库表是否存在 ===' AS 'status';

-- 检查 merchants 表
SELECT 'merchants表' AS 'table_name',
       CASE WHEN COUNT(*) > 0 THEN '存在' ELSE '不存在' END AS 'status'
FROM information_schema.tables
WHERE table_schema = 'shopping_website_one'
  AND table_name = 'merchants';

-- 检查 merchant_accounts 表
SELECT 'merchant_accounts表' AS 'table_name',
       CASE WHEN COUNT(*) > 0 THEN '存在' ELSE '不存在' END AS 'status'
FROM information_schema.tables
WHERE table_schema = 'shopping_website_one'
  AND table_name = 'merchant_accounts';

-- 检查 merchant_shops 表
SELECT 'merchant_shops表' AS 'table_name',
       CASE WHEN COUNT(*) > 0 THEN '存在' ELSE '不存在' END AS 'status'
FROM information_schema.tables
WHERE table_schema = 'shopping_website_one'
  AND table_name = 'merchant_shops';

SELECT '=== 检查表结构 ===' AS 'status';

-- 检查 merchant_accounts 表结构
DESCRIBE merchant_accounts;

-- 检查 merchant_shops 表结构
DESCRIBE merchant_shops;

SELECT '=== 检查外键约束 ===' AS 'status';

-- 检查外键约束
SELECT
    CONSTRAINT_NAME,
    TABLE_NAME,
    COLUMN_NAME,
    REFERENCED_TABLE_NAME,
    REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND (TABLE_NAME = 'merchant_accounts' OR TABLE_NAME = 'merchant_shops');

SELECT '=== 数据迁移状态检查 ===' AS 'status';

-- 检查迁移后的数据
SELECT 'merchant_accounts数据量' AS 'check_item', COUNT(*) AS 'count'
FROM merchant_accounts;

SELECT 'merchant_shops数据量' AS 'check_item', COUNT(*) AS 'count'
FROM merchant_shops;

SELECT 'merchants数据量' AS 'check_item', COUNT(*) AS 'count'
FROM merchants;

SELECT '=== 数据一致性检查 ===' AS 'status';

-- 检查数据一致性
SELECT
    '账户-店铺关联检查' AS 'check_item',
    (SELECT COUNT(*) FROM merchant_accounts a
     LEFT JOIN merchant_shops s ON a.merchant_id = s.merchant_id
     WHERE s.merchant_id IS NULL) AS 'orphan_accounts',
    (SELECT COUNT(*) FROM merchant_shops s
     LEFT JOIN merchant_accounts a ON a.merchant_id = s.merchant_id
     WHERE a.merchant_id IS NULL) AS 'orphan_shops';
