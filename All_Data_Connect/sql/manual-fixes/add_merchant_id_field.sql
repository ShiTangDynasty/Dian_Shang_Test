-- =====================================================
-- OpenSpec 变更提案：添加 merchant_id 字段
-- 需求：merchant_accounts 表的 merchant_id = id，用于关联店铺信息
-- =====================================================

USE shopping_website_one;

SELECT '=== 步骤1: 检查 merchant_id 字段是否存在 ===' AS 'step';

-- 检查字段是否存在
SELECT
    COLUMN_NAME,
    DATA_TYPE,
    IS_NULLABLE,
    COLUMN_DEFAULT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_accounts'
  AND COLUMN_NAME = 'merchant_id';

SELECT '=== 步骤2: 如果字段不存在，添加字段 ===' AS 'step';

-- 检查字段是否存在，不存在则添加
BEGIN
DECLARE col_exists INT DEFAULT 0;
SELECT COUNT(*) INTO col_exists
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_accounts'
  AND COLUMN_NAME = 'merchant_id';

IF col_exists = 0 THEN
    -- 添加 merchant_id 字段
    ALTER TABLE merchant_accounts
    ADD COLUMN merchant_id INT NOT NULL DEFAULT 0 COMMENT '商户ID（等于账户ID，用于关联店铺）' AFTER id;

    -- 添加唯一索引
    ALTER TABLE merchant_accounts
    ADD UNIQUE KEY uk_merchant_id (merchant_id);

    SELECT '已添加 merchant_id 字段和 uk_merchant_id 索引' AS 'result';
ELSE
    SELECT 'merchant_id 字段已存在' AS 'result';
END IF;
END;

SELECT '=== 步骤3: 更新现有数据的 merchant_id ===' AS 'step';

-- 更新现有数据的 merchant_id = id
UPDATE merchant_accounts SET merchant_id = id WHERE merchant_id = 0 OR merchant_id IS NULL;

SELECT CONCAT('已更新 ', COUNT(*), ' 条记录的 merchant_id') AS 'result'
FROM merchant_accounts;

SELECT '=== 步骤4: 验证修改结果 ===' AS 'step';

-- 查看修改后的表结构
SELECT
    COLUMN_NAME,
    DATA_TYPE,
    IS_NULLABLE,
    COLUMN_DEFAULT,
    COLUMN_COMMENT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_accounts'
ORDER BY ORDINAL_POSITION;

-- 查看索引信息
SELECT
    INDEX_NAME,
    NON_UNIQUE,
    INDEX_TYPE,
    COLUMN_NAME
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_accounts'
ORDER BY INDEX_NAME;

-- 验证 merchant_id = id
SELECT
    id,
    merchant_id,
    CASE WHEN id = merchant_id THEN '✅ 正确' ELSE '❌ 错误' END AS '验证结果'
FROM merchant_accounts
LIMIT 10;

SELECT '=== 修复完成 ===' AS 'step';
SELECT '请重启后端服务使更改生效。' AS 'message';
