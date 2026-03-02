# 变更：为商户地址添加省/市/县三级联动选择

## Why

当前商户地址仅使用单一文本框输入，存在以下问题：
- 用户输入的地址格式不统一，难以标准化
- 无法有效验证地址信息的准确性
- 数据统计分析时难以按地区分组

## What Changes

- **MODIFIED** 商户地址输入方式：从单一文本框改为省/市/县三级联动选择 + 详细地址文本框
- **MODIFIED** 数据库字段：将 `address` 字段拆分为 `province`（省）、`city`（市）、`district`（县）、`address_detail`（详细地址）
- **ADDED** 省市区数据源：引入中国省市区三级行政区划数据
- **ADDED** 地址联动逻辑：选择省后动态加载市，选择市后动态加载县

### 变更页面

1. `Admin_GL/add-merchant.html` - 添加商户页面
2. `Admin_GL/edit-merchant.html` - 编辑商户页面
3. `Admin_GL/merchant-info.html` - 店铺信息管理页面

### 数据结构变更

| 新字段 | 类型 | 说明 |
|-------|------|------|
| `province` | VARCHAR(50) | 省份名称 |
| `province_code` | VARCHAR(10) | 省份编码 |
| `city` | VARCHAR(50) | 城市名称 |
| `city_code` | VARCHAR(10) | 城市编码 |
| `district` | VARCHAR(50) | 区县名称 |
| `district_code` | VARCHAR(10) | 区县编码 |
| `address_detail` | VARCHAR(255) | 详细地址 |

## Impact

- **Affected specs**: merchant-management
- **Affected code**:
  - `Admin_GL/js/admin.js` - 地址联动逻辑、数据处理
  - `Admin_GL/add-merchant.html` - 地址选择表单
  - `Admin_GL/edit-merchant.html` - 地址选择表单
  - `Admin_GL/merchant-info.html` - 地址选择表单
  - `All_Data_Connect/routes/admin.js` - API 数据结构变更
  - `All_Data_Connect/config/database.sql` - 数据库迁移脚本
- **Migration required**: 是，需要为现有商户数据提供兼容性处理
