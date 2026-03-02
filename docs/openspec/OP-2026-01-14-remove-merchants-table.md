# OpenSpec 变更提案

## 项目信息
- **项目名称**: 淘淘购物电商平台 (shopping-website-backend)
- **提案日期**: 2026-01-14
- **提案人**: Claude AI Assistant
- **提案版本**: 1.0
- **提案类型**: 数据库架构重构 / 技术债务清理

---

## 1. 执行摘要

本提案旨在完成商户管理模块的数据库架构重构，主要包括以下目标：

1. **删除废弃的 `merchants` 表**：数据已迁移至 `merchant_accounts` 和 `merchant_shops` 表，该表已冗余
2. **统一店铺管理数据源**：确保所有店铺管理相关功能直接从新表获取数据
3. **优化数据访问代码**：清理杂余的数据库连接和查询代码，提高代码质量和可维护性

---

## 2. 背景与动机

### 2.1 当前问题

| 问题 | 影响 | 严重程度 |
|-----|-----|---------|
| `merchants` 表冗余 | 数据重复存储，增加维护复杂度 | 中 |
| 多表JOIN查询 | 店铺管理API存在不必要的 `merchants` 表JOIN | 中 |
| 代码重复 | 路由文件中存在大量相似的查询逻辑 | 低 |
| 外键依赖复杂 | `products` 表外键依赖 `merchants` 表 | 高 |

### 2.2 现有架构

```
merchants (冗余表)
    ├── merchant_accounts (账户信息) - merchant_id FK -> merchants
    ├── merchant_shops (店铺信息) - merchant_id FK -> merchants
    └── products (商品信息) - merchant_id FK -> merchants
```

### 2.3 目标架构

```
merchant_accounts (主表)
    └── merchant_shops (店铺信息) - merchant_id FK -> merchant_accounts.id
        └── products (商品信息) - merchant_id FK -> merchant_accounts.id
```

---

## 3. 变更范围

### 3.1 数据库变更

| 变更类型 | 对象 | 描述 |
|---------|-----|-----|
| 删除表 | `merchants` | 删除冗余的商户主表 |
| 修改表 | `merchant_accounts` | 将 id 设为主键，移除外键约束 |
| 修改表 | `merchant_shops` | 修改外键指向 `merchant_accounts` |
| 修改表 | `products` | 修改外键指向 `merchant_accounts` |
| 重建索引 | `merchant_accounts` | 确保查询性能 |

### 3.2 代码变更

| 文件 | 变更类型 | 描述 |
|-----|---------|-----|
| `routes/admin.js` | 重构 | 移除所有 `merchants` 表查询，改用新表 |
| `routes/merchant-accounts.js` | 优化 | 移除冗余的 `merchants` JOIN |
| `routes/merchant-shops.js` | 优化 | 移除冗余的 `merchants` JOIN |
| `config/database.sql` | 更新 | 更新表结构和外键定义 |

### 3.3 迁移脚本

| 脚本 | 描述 |
|-----|-----|
| `migrations/remove_merchants_table.sql` | 删除 `merchants` 表并重建外键 |

---

## 4. 详细设计

### 4.1 表结构变更

#### 4.1.1 `merchant_accounts` 表 (修改后)

```sql
CREATE TABLE IF NOT EXISTS `merchant_accounts` (
    `id` INT NOT NULL AUTO_INCREMENT COMMENT '账户ID (作为主商户ID)',
    `username` VARCHAR(50) NOT NULL COMMENT '登录账号',
    `email` VARCHAR(100) NOT NULL COMMENT '登录邮箱',
    `password` VARCHAR(255) NOT NULL COMMENT '加密密码',
    `avatar` TEXT DEFAULT NULL COMMENT '商户头像（Base64或URL）',
    `status` ENUM('active', 'inactive', 'banned') DEFAULT 'active' COMMENT '账户状态',
    `last_login_at` DATETIME DEFAULT NULL COMMENT '最后登录时间',
    `created_at` DATETIME NOT NULL COMMENT '创建时间',
    `updated_at` DATETIME NOT NULL COMMENT '更新时间',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_username` (`username`),
    UNIQUE KEY `uk_email` (`email`),
    KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='商户账户信息表';
```

#### 4.1.2 `merchant_shops` 表 (修改后)

```sql
CREATE TABLE IF NOT EXISTS `merchant_shops` (
    `id` INT NOT NULL AUTO_INCREMENT COMMENT '店铺ID',
    `account_id` INT NOT NULL COMMENT '账户ID（关联merchant_accounts表）',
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
    UNIQUE KEY `uk_account_id` (`account_id`),
    KEY `idx_shop_name` (`shop_name`),
    KEY `idx_rating` (`rating`),
    CONSTRAINT `fk_shop_account` FOREIGN KEY (`account_id`)
        REFERENCES `merchant_accounts`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='商户店铺信息表';
```

#### 4.1.3 `products` 表 (外键修改)

```sql
-- 修改外键从 merchants 指向 merchant_accounts
ALTER TABLE `products`
DROP FOREIGN KEY IF EXISTS `fk_product_merchant`,
ADD CONSTRAINT `fk_product_account`
    FOREIGN KEY (`merchant_id`) REFERENCES `merchant_accounts`(`id`) ON DELETE CASCADE;
```

### 4.2 API 路由变更

#### 4.2.1 商户列表 API (更新后)

**变更前** (`GET /api/admin/merchants`):
```sql
SELECT * FROM merchants WHERE ...
```

**变更后** (`GET /api/admin/merchants/full-list`):
```sql
SELECT
    a.id, a.username, a.email, a.status, a.avatar,
    s.shop_name, s.contact_name, s.contact_phone, s.rating, s.followers_count
FROM merchant_accounts a
LEFT JOIN merchant_shops s ON a.id = s.account_id
WHERE ...
```

#### 4.2.2 店铺列表 API (优化后)

**变更前** (存在冗余 JOIN):
```sql
SELECT s.*, a.username, a.status
FROM merchant_shops s
LEFT JOIN merchants m ON s.merchant_id = m.id
LEFT JOIN merchant_accounts a ON s.merchant_id = a.merchant_id
```

**变更后** (直接关联):
```sql
SELECT s.*, a.username, a.status
FROM merchant_shops s
LEFT JOIN merchant_accounts a ON s.account_id = a.id
```

---

## 5. 影响分析

### 5.1 风险评估

| 风险 | 可能性 | 影响 | 缓解措施 |
|-----|-------|-----|---------|
| 数据丢失 | 低 | 高 | 执行完整备份，验证迁移数据 |
| 外键约束失败 | 中 | 高 | 禁用外键检查后执行迁移 |
| API 兼容性问题 | 中 | 中 | 保持 API 响应格式一致 |
| 性能下降 | 低 | 中 | 确保索引正确 |

### 5.2 回滚计划

1. **备份当前数据库**：
   ```bash
   mysqldump -u root -p shopping_website_one > backup_$(date +%Y%m%d).sql
   ```

2. **保留迁移脚本**：
   - `migrations/split_merchant_tables.sql` - 创建新表
   - `migrations/remove_merchants_table.sql` - 删除旧表

3. **版本控制**：
   - 所有变更通过 Git 管理
   - 保留完整提交历史

### 5.3 兼容性考虑

- **API 向后兼容**：保持响应数据结构不变
- **前端渐进迁移**：前端可逐步切换到新 API
- **数据完整性**：确保 `account_id` 与 `merchant_id` 对应关系正确

---

## 6. 实施计划

### 阶段一：数据库迁移 (预计时间：5分钟)

1. 备份当前数据库
2. 执行外键重建脚本
3. 删除 `merchants` 表
4. 验证数据完整性

### 阶段二：后端代码重构 (预计时间：15分钟)

1. 更新 `routes/admin.js` - 移除所有 `merchants` 表引用
2. 更新 `routes/merchant-accounts.js` - 优化查询逻辑
3. 更新 `routes/merchant-shops.js` - 优化查询逻辑
4. 更新 `config/database.sql` - 更新表结构定义

### 阶段三：测试验证 (预计时间：10分钟)

1. 验证所有 API 端点正常响应
2. 验证数据完整性
3. 验证性能无明显下降

### 阶段四：文档更新 (预计时间：5分钟)

1. 更新 API 文档
2. 更新数据库架构图
3. 记录变更日志

---

## 7. 验收标准

### 功能验收

- [ ] 所有商户管理 API 正常工作
- [ ] 所有店铺管理 API 正常工作
- [ ] 商品管理功能正常工作（验证外键）
- [ ] 管理员登录/认证正常

### 数据验收

- [ ] `merchant_accounts` 表数据完整
- [ ] `merchant_shops` 表数据完整
- [ ] `products` 表外键指向正确
- [ ] 无orphan记录

### 性能验收

- [ ] API 响应时间无明显增加
- [ ] 数据库查询效率未下降
- [ ] 无额外索引碎片

---

## 8. 附录

### A. 相关文件

| 文件路径 | 描述 |
|---------|-----|
| `All_Data_Connect/config/database.sql` | 数据库 Schema |
| `All_Data_Connect/routes/admin.js` | 管理后台路由 |
| `All_Data_Connect/routes/merchant-accounts.js` | 商户账户路由 |
| `All_Data_Connect/routes/merchant-shops.js` | 店铺管理路由 |
| `All_Data_Connect/migrations/split_merchant_tables.sql` | 拆分迁移脚本 |

### B. 变更日志

| 版本 | 日期 | 描述 |
|-----|-----|-----|
| 1.0 | 2026-01-14 | 初始提案 |

---

## 9. 审批

| 角色 | 姓名 | 签名 | 日期 |
|-----|-----|-----|-----|
| 提案人 | Claude AI | | 2026-01-14 |
| 技术负责人 | | | |
| 项目经理 | | | |

---

*本提案遵循 OpenSpec 标准格式编制*
