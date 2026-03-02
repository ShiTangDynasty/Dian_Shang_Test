-- 在 MySQL 中执行以下命令
USE shopping_website_one;

-- 1. 检查字段是否存在
SELECT COLUMN_NAME FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'shopping_website_one'
  AND TABLE_NAME = 'merchant_accounts'
  AND COLUMN_NAME = 'merchant_id';

-- 2. 如果 uk_merchant_id 索引不存在，添加索引
ALTER TABLE merchant_accounts ADD UNIQUE KEY uk_merchant_id (merchant_id);

-- 3. 更新现有数据：merchant_id = id
UPDATE merchant_accounts SET merchant_id = id WHERE id != merchant_id;

-- 4. 验证结果
SELECT id, merchant_id, username,
       CASE WHEN id = merchant_id THEN '正确' ELSE '错误' END AS 验证
FROM merchant_accounts LIMIT 5;
