-- =====================================================
-- OpenSpec 变更提案：更新现有数据的 merchant_id
-- 需求：merchant_accounts 表的 merchant_id = id
-- 注意：此脚本假设 merchant_id 字段已存在
-- =====================================================

USE shopping_website_one;

SELECT '=== 步骤1: 验证 merchant_id 字段是否存在 ===' AS 'step';

SELECT
    COLUMN_NAME,
    DATA_TYPE,
    IS_NULLABLE,
    COLUMN_DEFAULT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_accounts'
  AND COLUMN_NAME = 'merchant_id';

SELECT '=== 步骤2: 检查 uk_merchant_id 索引是否存在 ===' AS 'step';

SELECT
    INDEX_NAME,
    NON_UNIQUE,
    INDEX_TYPE,
    COLUMN_NAME
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_accounts'
  AND INDEX_NAME = 'uk_merchant_id';

SELECT '=== 步骤3: 如果索引不存在，添加索引 ===' AS 'step';

BEGIN
DECLARE idx_exists INT DEFAULT 0;
SELECT COUNT(*) INTO idx_exists
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_accounts'
  AND INDEX_NAME = 'uk_merchant_id';

IF idx_exists = 0 THEN
    ALTER TABLE merchant_accounts ADD UNIQUE KEY uk_merchant_id (merchant_id);
    SELECT '已添加 uk_merchant_id 唯一索引' AS 'result';
ELSE
    SELECT 'uk_merchant_id 索引已存在' AS 'result';
END IF;
END;

SELECT '=== 步骤4: 更新现有数据的 merchant_id = id ===' AS 'step';

-- 更新现有数据的 merchant_id = id（仅更新未正确设置的记录）
UPDATE merchant_accounts SET merchant_id = id WHERE id != merchant_id;

SELECT CONCAT('已更新 ', ROW_COUNT(), ' 条记录的 merchant_id') AS 'result';

SELECT '=== 步骤5: 验证修改结果 ===' AS 'step';

-- 验证 merchant_id = id
SELECT
    id,
    merchant_id,
    username,
    CASE WHEN id = merchant_id THEN '✅ 正确' ELSE '❌ 错误' END AS '验证结果'
FROM merchant_accounts
LIMIT 10;

-- 检查是否还有未正确设置的记录
SELECT
    COUNT(*) AS '未设置的记录数'
FROM merchant_accounts
WHERE id != merchant_id;

SELECT '=== 完成 ===' AS 'step';
SELECT '请重启后端服务使更改生效。' AS 'message';
