-- 商户地址字段拆分迁移脚本
-- 执行时间：2026-01-13
-- 功能：将原有的单一 address 字段拆分为省/市/县/详细地址四个字段
-- 注意：此脚本兼容 MySQL 5.7/8.0+ 版本

USE shopping_website_one;

-- 步骤1：添加新的地址字段
ALTER TABLE merchants
ADD COLUMN province VARCHAR(50) DEFAULT NULL COMMENT '省份名称' AFTER status;

ALTER TABLE merchants
ADD COLUMN province_code VARCHAR(10) DEFAULT NULL COMMENT '省份编码' AFTER province;

ALTER TABLE merchants
ADD COLUMN city VARCHAR(50) DEFAULT NULL COMMENT '城市名称' AFTER province_code;

ALTER TABLE merchants
ADD COLUMN city_code VARCHAR(10) DEFAULT NULL COMMENT '城市编码' AFTER city;

ALTER TABLE merchants
ADD COLUMN district VARCHAR(50) DEFAULT NULL COMMENT '区县名称' AFTER city_code;

ALTER TABLE merchants
ADD COLUMN district_code VARCHAR(10) DEFAULT NULL COMMENT '区县编码' AFTER district;

ALTER TABLE merchants
ADD COLUMN address_detail VARCHAR(255) DEFAULT NULL COMMENT '详细地址' AFTER district_code;

-- 步骤2：添加索引以优化查询性能
CREATE INDEX idx_merchants_province ON merchants(province);
CREATE INDEX idx_merchants_city ON merchants(city);
CREATE INDEX idx_merchants_district ON merchants(district);

-- 步骤3：迁移现有数据（如果原 address 字段有数据）
-- 注意：这是一个简单的迁移尝试，实际使用时可能需要手动调整
-- UPDATE merchants SET
--     province = SUBSTRING_INDEX(SUBSTRING_INDEX(address, ' ', 1), ' ', -1),
--     address_detail = address
-- WHERE address IS NOT NULL AND address != '';

-- 验证新字段
-- SELECT id, shop_name, province, city, district, address_detail FROM merchants LIMIT 10;
