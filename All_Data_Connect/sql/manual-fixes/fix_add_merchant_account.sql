-- =====================================================
-- OpenSpec 变更提案：修复添加账户功能
-- 问题：添加账户信息不成功，没有连接后端数据库
-- =====================================================

-- 问题诊断：检查表是否存在
-- 执行此脚本检查数据库表状态
USE shopping_website_one;

SELECT '=== 步骤1: 检查表是否存在 ===' AS 'step';

SELECT
    'merchants' AS 'table_name',
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'shopping_website_one' AND table_name = 'merchants'
    ) THEN '✅ 存在' ELSE '❌ 不存在' END AS 'status';

SELECT
    'merchant_accounts' AS 'table_name',
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'shopping_website_one' AND table_name = 'merchant_accounts'
    ) THEN '✅ 存在' ELSE '❌ 不存在' END AS 'status';

SELECT
    'merchant_shops' AS 'table_name',
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'shopping_website_one' AND table_name = 'merchant_shops'
    ) THEN '✅ 存在' ELSE '❌ 不存在' END AS 'status';

SELECT '=== 步骤2: 如果表不存在，执行迁移脚本 ===' AS 'step';
SELECT '请在MySQL中执行以下命令：' AS 'message';
SELECT 'source migrations/split_merchant_tables.sql;' AS 'command';

-- =====================================================
-- 以下是迁移脚本的完整内容（如果需要直接执行）
-- =====================================================

-- 创建商户账户信息表（允许用户名重复，仅邮箱唯一）
-- 注意：merchant_id = id，用于关联店铺信息，无外键约束
CREATE TABLE IF NOT EXISTS `merchant_accounts` (
    `id` INT NOT NULL AUTO_INCREMENT COMMENT '账户ID',
    `merchant_id` INT NOT NULL COMMENT '商户ID（等于账户ID，用于关联店铺）',
    `username` VARCHAR(50) NOT NULL COMMENT '登录账号（允许重复）',
    `email` VARCHAR(100) NOT NULL COMMENT '登录邮箱',
    `password` VARCHAR(255) NOT NULL COMMENT '加密密码',
    `avatar` TEXT DEFAULT NULL COMMENT '商户头像（Base64或URL）',
    `status` ENUM('active', 'inactive', 'banned') DEFAULT 'active' COMMENT '账户状态',
    `last_login_at` DATETIME DEFAULT NULL COMMENT '最后登录时间',
    `created_at` DATETIME NOT NULL COMMENT '创建时间',
    `updated_at` DATETIME NOT NULL COMMENT '更新时间',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_email` (`email`),
    UNIQUE KEY `uk_merchant_id` (`merchant_id`),
    KEY `idx_username` (`username`),
    KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='商户账户信息表（用户名可重复，merchant_id=id）';

-- 创建商户店铺信息表（引用 merchant_accounts）
CREATE TABLE IF NOT EXISTS `merchant_shops` (
    `id` INT NOT NULL AUTO_INCREMENT COMMENT '店铺ID',
    `merchant_id` INT NOT NULL COMMENT '商户ID（关联merchants表）',
    `shop_name` VARCHAR(100) NOT NULL COMMENT '店铺名称',
    `logo` TEXT DEFAULT NULL COMMENT '店铺Logo（Base64或URL）',
    `description` TEXT DEFAULT NULL COMMENT '店铺描述',
    `contact_name` VARCHAR(50) DEFAULT NULL COMMENT '联系人姓名',
    `contact_phone` VARCHAR(20) DEFAULT NULL COMMENT '联系人电话',
    `contact_email` VARCHAR(100) DEFAULT NULL COMMENT '联系人邮箱',
    `phone` VARCHAR(20) DEFAULT NULL COMMENT '店铺联系电话',
    `province` VARCHAR(50) DEFAULT NULL COMMENT '省份',
    `province_code` VARCHAR(10) DEFAULT NULL COMMENT '省份编码',
    `city` VARCHAR(50) DEFAULT NULL COMMENT '城市',
    `city_code` VARCHAR(10) DEFAULT NULL COMMENT '城市编码',
    `district` VARCHAR(50) DEFAULT NULL COMMENT '区县',
    `district_code` VARCHAR(10) DEFAULT NULL COMMENT '区县编码',
    `address_detail` VARCHAR(255) DEFAULT NULL COMMENT '详细地址',
    `rating` DECIMAL(3,2) DEFAULT 0.00 COMMENT '店铺评分（0.00-5.00）',
    `followers_count` INT DEFAULT 0 COMMENT '粉丝数量',
    `created_at` DATETIME NOT NULL COMMENT '创建时间',
    `updated_at` DATETIME NOT NULL COMMENT '更新时间',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_merchant_id` (`merchant_id`),
    KEY `idx_shop_name` (`shop_name`),
    KEY `idx_rating` (`rating`),
    CONSTRAINT `fk_shop_merchant` FOREIGN KEY (`merchant_id`)
        REFERENCES `merchants`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='商户店铺信息表';

SELECT '=== 步骤3: 验证数据迁移 ===' AS 'step';

-- 检查账户表数据
SELECT 'merchant_accounts表数据量' AS 'check_item', COUNT(*) AS 'count'
FROM `merchant_accounts`;

-- 检查店铺表数据
SELECT 'merchant_shops表数据量' AS 'check_item', COUNT(*) AS 'count'
FROM `merchant_shops`;

SELECT '=== 修复完成 ===' AS 'step';
SELECT '请重启后端服务使更改生效。' AS 'message';
