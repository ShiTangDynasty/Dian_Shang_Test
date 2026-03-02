-- 商户管理模块重构 - 添加新字段
-- 执行时间：2026-01-07
-- 注意：此脚本兼容 MySQL 5.7/8.0+ 版本

USE shopping_website_one;

-- 添加商户头像字段
ALTER TABLE merchants
ADD COLUMN merchant_avatar VARCHAR(255) DEFAULT NULL COMMENT '商户头像URL' AFTER password;

-- 添加店铺联系人字段
ALTER TABLE merchants
ADD COLUMN contact_name VARCHAR(50) DEFAULT NULL COMMENT '店铺联系人姓名' AFTER shop_description;

-- 添加店铺联系人电话字段
ALTER TABLE merchants
ADD COLUMN contact_phone VARCHAR(20) DEFAULT NULL COMMENT '店铺联系人电话' AFTER contact_name;

-- 添加店铺联系人邮箱字段
ALTER TABLE merchants
ADD COLUMN contact_email VARCHAR(100) DEFAULT NULL COMMENT '店铺联系人邮箱' AFTER contact_phone;

-- 添加店铺评分字段
ALTER TABLE merchants
ADD COLUMN rating DECIMAL(3,2) DEFAULT 0.00 COMMENT '店铺评分（0.00-5.00）' AFTER contact_email;

-- 添加店铺粉丝量字段
ALTER TABLE merchants
ADD COLUMN followers_count INT DEFAULT 0 COMMENT '店铺被关注的粉丝量' AFTER rating;

-- 添加索引
ALTER TABLE merchants
ADD INDEX idx_contact_email (contact_email);

-- 添加索引
ALTER TABLE merchants
ADD INDEX idx_rating (rating);





