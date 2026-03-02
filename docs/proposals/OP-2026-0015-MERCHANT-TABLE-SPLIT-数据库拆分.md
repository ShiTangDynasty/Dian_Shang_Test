# OpenSpec 变更提案

## 提案信息

| 属性 | 值 |
|------|-----|
| **提案编号** | OP-2026-0015-MERCHANT-TABLE-SPLIT |
| **提案日期** | 2026-01-13 |
| **提案人** | 系统 |
| **模块** | Admin_GL / 商户管理模块 |
| **变更类型** | 数据库重构 / API优化 |
| **优先级** | 高 |
| **状态** | 待评审 |

---

## 1. 变更概述

### 1.1 背景说明

当前商户管理模块存在以下问题：

1. **数据耦合度高**：账户信息和店铺信息全部存储在 `merchants` 单表中，不利于独立扩展和维护
2. **数据冗余**：账户信息和店铺信息的更新频率不同，混合存储造成管理不便
3. **扩展性差**：未来如果需要添加更多账户类型或店铺类型，结构扩展困难
4. **前后端数据交互效率低**：获取完整商户信息需要从单表读取全部字段

### 1.2 目标状态

将 `merchants` 表拆分为两个独立的表：

```
┌─────────────────────────────────────────────────────────────┐
│                      数据库设计                              │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   ┌─────────────────┐          ┌─────────────────┐          │
│   │ merchant_accounts│◄────────►│ merchant_shops  │          │
│   │   (账户信息表)   │ merchant_id │   (店铺信息表)   │          │
│   └────────┬────────┘          └────────┬────────┘          │
│            │                             │                   │
│            │   merchant_id (外键)         │                   │
│            └──────────────┬──────────────┘                   │
│                           │                                  │
│                  ┌────────▼────────┐                         │
│                  │    merchants     │ (保留，仅存储基础信息)   │
│                  │   (基础信息表)    │                         │
│                  └──────────────────┘                         │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 1.3 预期收益

- ✅ **数据分离**：账户信息和店铺信息独立管理
- ✅ **扩展性强**：支持未来添加更多关联表
- ✅ **性能优化**：按需查询减少数据传输量
- ✅ **代码清晰**：前后端职责分明
- ✅ **维护简单**：各模块独立演进

---

## 2. 数据库设计

### 2.1 新表结构设计

#### 2.1.1 账户信息表 (`merchant_accounts`)

```sql
CREATE TABLE `merchant_accounts` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '账户ID',
    `merchant_id` INT UNSIGNED NOT NULL COMMENT '商户ID（关联merchants表）',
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
    KEY `idx_merchant_id` (`merchant_id`),
    KEY `idx_status` (`status`),
    CONSTRAINT `fk_account_merchant` FOREIGN KEY (`merchant_id`)
        REFERENCES `merchants`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='商户账户信息表';
```

#### 2.1.2 店铺信息表 (`merchant_shops`)

```sql
CREATE TABLE `merchant_shops` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '店铺ID',
    `merchant_id` INT UNSIGNED NOT NULL COMMENT '商户ID（关联merchants表）',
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
    `followers_count` INT UNSIGNED DEFAULT 0 COMMENT '粉丝数量',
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
```

### 2.2 字段映射关系

| 原merchants字段 | 新表 | 新字段 |
|----------------|------|--------|
| username | merchant_accounts | username |
| email | merchant_accounts | email |
| password | merchant_accounts | password |
| merchant_avatar | merchant_accounts | avatar |
| status | merchant_accounts | status |
| last_login_at | merchant_accounts | last_login_at |
| shop_name | merchant_shops | shop_name |
| shop_logo | merchant_shops | logo |
| shop_description | merchant_shops | description |
| contact_name | merchant_shops | contact_name |
| contact_phone | merchant_shops | contact_phone |
| contact_email | merchant_shops | contact_email |
| phone | merchant_shops | phone |
| province/city/district/address_detail | merchant_shops | province/city/district/address_detail |
| rating | merchant_shops | rating |
| followers_count | merchant_shops | followers_count |

### 2.3 API接口设计

#### 2.3.1 账户信息API

| 接口端点 | 方法 | 功能 |
|---------|------|------|
| `/api/admin/merchant-accounts` | GET | 获取账户信息列表（支持分页、搜索） |
| `/api/admin/merchant-accounts/:id` | GET | 获取单个账户信息 |
| `/api/admin/merchant-accounts/:id` | PUT | 更新账户信息 |
| `/api/admin/merchant-accounts/:id/password` | PUT | 更新密码 |
| `/api/admin/merchant-accounts/:id/avatar` | PUT | 更新头像 |
| `/api/admin/merchant-accounts/:id/status` | PUT | 更新账户状态 |
| `/api/admin/merchant-accounts/:id` | DELETE | 删除账户（级联删除店铺信息） |
| `/api/admin/merchant-accounts/check-username` | GET | 检查用户名唯一性 |
| `/api/admin/merchant-accounts/check-email` | GET | 检查邮箱唯一性 |

#### 2.3.2 店铺信息API

| 接口端点 | 方法 | 功能 |
|---------|------|------|
| `/api/admin/merchant-shops` | GET | 获取店铺信息列表（支持分页、搜索） |
| `/api/admin/merchant-shops/:id` | GET | 获取单个店铺信息 |
| `/api/admin/merchant-shops/:id` | PUT | 更新店铺信息 |
| `/api/admin/merchant-shops/:id/logo` | PUT | 更新店铺Logo |
| `/api/admin/merchant-shops/:id/rating` | PUT | 更新店铺评分 |
| `/api/admin/merchant-shops/:id/followers` | PUT | 更新粉丝数量 |
| `/api/admin/merchant-shops/:id` | DELETE | 删除店铺（慎用，应级联） |
| `/api/admin/merchant-shops/by-account/:accountId` | GET | 根据账户ID获取店铺信息 |

#### 2.3.3 联立查询API

| 接口端点 | 方法 | 功能 |
|---------|------|------|
| `/api/admin/merchants/:id/full` | GET | 获取完整商户信息（账户+店铺） |
| `/api/admin/merchants/full-list` | GET | 获取完整商户列表（关联查询） |

---

## 3. 详细设计

### 3.1 后端路由设计

```javascript
// 账户信息路由
router.get('/merchant-accounts', authenticateToken, checkAdmin, getAccountList);
router.get('/merchant-accounts/:id', authenticateToken, checkAdmin, getAccountDetail);
router.put('/merchant-accounts/:id', authenticateToken, checkAdmin, updateAccount);
router.put('/merchant-accounts/:id/password', authenticateToken, checkAdmin, updatePassword);
router.put('/merchant-accounts/:id/avatar', authenticateToken, checkAdmin, updateAvatar);
router.put('/merchant-accounts/:id/status', authenticateToken, checkAdmin, updateAccountStatus);
router.delete('/merchant-accounts/:id', authenticateToken, checkAdmin, deleteAccount);
router.get('/merchant-accounts/check-username', authenticateToken, checkAdmin, checkUsername);
router.get('/merchant-accounts/check-email', authenticateToken, checkAdmin, checkEmail);

// 店铺信息路由
router.get('/merchant-shops', authenticateToken, checkAdmin, getShopList);
router.get('/merchant-shops/:id', authenticateToken, checkAdmin, getShopDetail);
router.put('/merchant-shops/:id', authenticateToken, checkAdmin, updateShop);
router.put('/merchant-shops/:id/logo', authenticateToken, checkAdmin, updateShopLogo);
router.put('/merchant-shops/:id/rating', authenticateToken, checkAdmin, updateRating);
router.put('/merchant-shops/:id/followers', authenticateToken, checkAdmin, updateFollowers);
router.delete('/merchant-shops/:id', authenticateToken, checkAdmin, deleteShop);
router.get('/merchant-shops/by-account/:accountId', authenticateToken, checkAdmin, getShopByAccount);

// 联立查询路由
router.get('/merchants/:id/full', authenticateToken, checkAdmin, getFullMerchant);
router.get('/merchants/full-list', authenticateToken, checkAdmin, getFullMerchantList);
```

### 3.2 响应数据结构

#### 3.2.1 账户信息响应

```json
{
    "success": true,
    "data": {
        "id": 1,
        "merchantId": 1,
        "username": "shop001",
        "email": "shop001@example.com",
        "avatar": "data:image/png;base64,...",
        "status": "active",
        "lastLoginAt": "2026-01-13T10:00:00.000Z",
        "createdAt": "2026-01-01T00:00:00.000Z",
        "updatedAt": "2026-01-13T10:00:00.000Z"
    }
}
```

#### 3.2.2 店铺信息响应

```json
{
    "success": true,
    "data": {
        "id": 1,
        "merchantId": 1,
        "shopName": "我的店铺",
        "logo": "data:image/png;base64,...",
        "description": "这是一个测试店铺",
        "contactName": "张三",
        "contactPhone": "13800138000",
        "contactEmail": "contact@example.com",
        "phone": "010-12345678",
        "address": {
            "province": "北京",
            "provinceCode": "110000",
            "city": "北京",
            "cityCode": "110100",
            "district": "朝阳区",
            "districtCode": "110105",
            "detail": "某某路123号"
        },
        "rating": 4.50,
        "followersCount": 100,
        "createdAt": "2026-01-01T00:00:00.000Z",
        "updatedAt": "2026-01-13T10:00:00.000Z"
    }
}
```

#### 3.2.3 完整商户信息响应

```json
{
    "success": true,
    "data": {
        "id": 1,
        "account": {
            "id": 1,
            "username": "shop001",
            "email": "shop001@example.com",
            "avatar": "data:image/png;base64,...",
            "status": "active",
            "lastLoginAt": "2026-01-13T10:00:00.000Z"
        },
        "shop": {
            "id": 1,
            "shopName": "我的店铺",
            "logo": "data:image/png;base64,...",
            "description": "这是一个测试店铺",
            "contactName": "张三",
            "contactPhone": "13800138000",
            "contactEmail": "contact@example.com",
            "address": { ... },
            "rating": 4.50,
            "followersCount": 100
        },
        "createdAt": "2026-01-01T00:00:00.000Z",
        "updatedAt": "2026-01-13T10:00:00.000Z"
    }
}
```

---

## 4. 影响分析

### 4.1 数据库变更

| 操作 | 影响范围 | 风险等级 |
|------|---------|---------|
| 创建merchant_accounts表 | 新建表 | 低 |
| 创建merchant_shops表 | 新建表 | 低 |
| 数据迁移 | merchants表 | 中 |
| 外键约束 | 数据完整性 | 低 |

### 4.2 后端变更

| 组件 | 文件 | 影响程度 |
|------|------|---------|
| 新增路由 | `routes/merchant-accounts.js` | 新建 |
| 新增路由 | `routes/merchant-shops.js` | 新建 |
| 修改路由 | `routes/admin.js` | 中 |
| 新增迁移脚本 | `migrations/split_merchant_tables.sql` | 新建 |

### 4.3 前端变更

| 组件 | 文件 | 影响程度 |
|------|------|---------|
| API函数 | `js/api.js` | 中 |
| 账户信息页面 | `merchant-account.html` | 高 |
| 店铺信息页面 | `merchant-info.html` | 高 |

### 4.4 风险评估

| 风险类型 | 风险描述 | 可能性 | 影响 | 应对措施 |
|---------|---------|-------|------|---------|
| 数据迁移失败 | 历史数据迁移不完整 | 低 | 高 | 备份数据，分批迁移 |
| 外键约束错误 | 删除商户时约束冲突 | 低 | 中 | 使用级联删除 |
| 停机时间 | 数据库迁移需要停机 | 中 | 中 | 选择低峰期执行 |
| 回滚困难 | 迁移后回滚复杂 | 中 | 高 | 保留回滚脚本 |

### 4.5 回滚计划

如需回滚：
1. 停止服务
2. 删除新表
3. 恢复原merchants表数据
4. 恢复后端路由
5. 恢复前端代码

回滚时间预估：2小时

---

## 5. 实现计划

### 5.1 任务分解

| 任务ID | 任务名称 | 工时估计 | 依赖 |
|-------|---------|---------|------|
| TASK-001 | 创建数据库迁移脚本 | 1小时 | - |
| TASK-002 | 执行数据迁移 | 30分钟 | TASK-001 |
| TASK-003 | 创建账户信息路由 | 2小时 | TASK-001 |
| TASK-004 | 创建店铺信息路由 | 2小时 | TASK-001 |
| TASK-005 | 创建联立查询路由 | 1小时 | TASK-003, TASK-004 |
| TASK-006 | 更新前端API函数 | 1小时 | TASK-003~TASK-005 |
| TASK-007 | 更新账户信息页面 | 2小时 | TASK-006 |
| TASK-008 | 更新店铺信息页面 | 2小时 | TASK-006 |
| TASK-009 | 完整回归测试 | 2小时 | TASK-007, TASK-008 |

### 5.2 里程碑

| 里程碑 | 目标 | 预计完成时间 |
|-------|------|-------------|
| M1 | 数据库迁移脚本创建完成 | T+1小时 |
| M2 | 数据库迁移执行完成 | T+1.5小时 |
| M3 | 后端API开发完成 | T+5.5小时 |
| M4 | 前端API调用更新完成 | T+6.5小时 |
| M5 | 前端页面更新完成 | T+10.5小时 |
| M6 | 回归测试通过 | T+12.5小时 |

---

## 6. 测试计划

### 6.1 测试范围

| 测试类型 | 测试内容 | 预期结果 |
|---------|---------|---------|
| 单元测试 | 数据迁移脚本 | 所有历史数据正确迁移 |
| 单元测试 | API接口 | 接口正常响应 |
| 集成测试 | 账户-店铺关联 | 正确联立查询 |
| 集成测试 | 外键约束 | 级联删除正常 |
| 功能测试 | 前端页面 | 数据显示正常 |
| 性能测试 | 大数据量查询 | 响应时间 < 2秒 |

### 6.2 测试用例

| 用例ID | 用例名称 | 测试步骤 | 预期结果 |
|--------|---------|---------|---------|
| TC-001 | 数据迁移 | 执行迁移脚本 | 历史数据完整迁移 |
| TC-002 | 账户列表 | 调用账户列表API | 返回分页数据 |
| TC-003 | 店铺列表 | 调用店铺列表API | 返回分页数据 |
| TC-004 | 完整商户信息 | 调用联立查询API | 返回完整数据 |
| TC-005 | 账户更新 | 更新账户信息 | 数据正确更新 |
| TC-006 | 店铺更新 | 更新店铺信息 | 数据正确更新 |
| TC-007 | 级联删除 | 删除商户 | 账户和店铺同时删除 |
| TC-008 | 前端列表 | 打开账户信息页 | 正确显示列表 |
| TC-009 | 前端详情 | 点击查看详情 | 正确显示详情 |
| TC-010 | 前端编辑 | 编辑并保存 | 数据正确更新 |

---

## 7. 验收标准

- [ ] 数据库迁移脚本执行成功
- [ ] 所有历史数据正确迁移到新表
- [ ] 账户信息API接口正常
- [ ] 店铺信息API接口正常
- [ ] 联立查询API接口正常
- [ ] 前端页面数据展示正常
- [ ] 账户和店铺信息可以正确联立
- [ ] 删除商户时正确级联删除
- [ ] 回归测试全部通过

---

## 8. 附件

### 8.1 数据库配置参考

```javascript
// config/database.js 中的表配置
const TABLE_MERCHANTS = 'merchants';
const TABLE_MERCHANT_ACCOUNTS = 'merchant_accounts';
const TABLE_MERCHANT_SHOPS = 'merchant_shops';
```

### 8.2 数据迁移脚本位置

`All_Data_Connect/migrations/split_merchant_tables.sql`

### 8.3 变更日志

| 版本 | 日期 | 变更内容 | 作者 |
|-----|------|---------|------|
| 1.0 | 2026-01-13 | 初始提案 | AI |
