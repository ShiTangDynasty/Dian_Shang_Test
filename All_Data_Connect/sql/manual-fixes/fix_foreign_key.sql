-- =====================================================
-- OpenSpec 变更提案：删除错误的外键约束
-- 问题：外键约束引用不存在的 merchants 表导致创建商户失败
-- 解决方案：删除 fk_account_merchant 和 fk_shop_merchant 外键约束
-- =====================================================

USE shopping_website_one;

SELECT '=== 步骤1: 检查 merchant_accounts 表的外键约束 ===' AS 'step';

SELECT
    CONSTRAINT_NAME,
    COLUMN_NAME,
    REFERENCED_TABLE_NAME,
    REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_accounts'
  AND CONSTRAINT_NAME IS NOT NULL
  AND REFERENCED_TABLE_NAME IS NOT NULL;

SELECT '=== 步骤2: 删除 fk_account_merchant 外键约束 ===' AS 'step';

BEGIN
DECLARE fk_exists INT DEFAULT 0;
SELECT COUNT(*) INTO fk_exists
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_accounts'
  AND CONSTRAINT_NAME = 'fk_account_merchant';

IF fk_exists > 0 THEN
    ALTER TABLE merchant_accounts DROP FOREIGN KEY fk_account_merchant;
    SELECT '已删除 fk_account_merchant 外键约束' AS 'result';
ELSE
    SELECT 'fk_account_merchant 外键约束不存在或已删除' AS 'result';
END IF;
END;

SELECT '=== 步骤3: 检查 merchant_shops 表的外键约束 ===' AS 'step';

SELECT
    CONSTRAINT_NAME,
    COLUMN_NAME,
    REFERENCED_TABLE_NAME,
    REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_shops'
  AND CONSTRAINT_NAME IS NOT NULL
  AND REFERENCED_TABLE_NAME IS NOT NULL;

SELECT '=== 步骤4: 删除 fk_shop_merchant 外键约束 ===' AS 'step';

BEGIN
DECLARE fk_shop_exists INT DEFAULT 0;
SELECT COUNT(*) INTO fk_shop_exists
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_shops'
  AND CONSTRAINT_NAME = 'fk_shop_merchant';

IF fk_shop_exists > 0 THEN
    ALTER TABLE merchant_shops DROP FOREIGN KEY fk_shop_merchant;
    SELECT '已删除 fk_shop_merchant 外键约束' AS 'result';
ELSE
    SELECT 'fk_shop_merchant 外键约束不存在或已删除' AS 'result';
END IF;
END;

SELECT '=== 步骤5: 验证修改结果 ===' AS 'step';

-- 验证 merchant_accounts 表已无外键约束引用 merchants
SELECT
    CONSTRAINT_NAME,
    COLUMN_NAME,
    REFERENCED_TABLE_NAME,
    REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_accounts'
  AND CONSTRAINT_NAME IS NOT NULL;

-- 验证 merchant_shops 表的外键约束已更新为引用 merchant_accounts
SELECT
    CONSTRAINT_NAME,
    COLUMN_NAME,
    REFERENCED_TABLE_NAME,
    REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_shops'
  AND CONSTRAINT_NAME IS NOT NULL;

SELECT '=== 修复完成 ===' AS 'step';
SELECT '请重启后端服务使更改生效。' AS 'message';
