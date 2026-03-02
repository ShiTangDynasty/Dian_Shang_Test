# Change: 将商户管理模块拆分为账户管理和基本信息管理

## Why
当前商户管理将所有信息混在一起，不够清晰。需要将商户管理拆分为两个独立的模块：
1. **商户账户管理**：管理商户的登录凭证（登录账户、登录密码、商户头像）
2. **商户基本信息管理**：管理店铺的运营信息（店铺名称、联系人、联系方式、评分、粉丝量、地址）

这样的拆分可以：
- 提高管理界面的清晰度和易用性
- 便于不同权限的管理员管理不同模块
- 优化数据库结构，添加缺失的字段（评分、粉丝量、联系人信息等）
- 改善数据组织和维护性

## What Changes
- **数据库结构优化**：
  - 添加 `merchant_avatar` 字段（商户头像）
  - 添加 `contact_name` 字段（店铺联系人）
  - 添加 `contact_phone` 字段（店铺联系人电话）
  - 添加 `contact_email` 字段（店铺联系人邮箱）
  - 添加 `rating` 字段（店铺评分，DECIMAL(3,2)）
  - 添加 `followers_count` 字段（店铺被关注的粉丝量，INT）
  - 创建数据库迁移脚本
- **后端 API 重构**：
  - 创建商户账户管理 API（更新登录账户、密码、头像）
  - 创建商户基本信息管理 API（更新店铺信息、联系人、评分、粉丝量等）
  - 优化现有商户 API，分离账户和基本信息字段
  - 更新数据验证逻辑
- **前端页面重构**：
  - 创建 `merchant-account.html` - 商户账户管理页面
  - 创建 `merchant-info.html` - 商户基本信息管理页面
  - 更新商户列表页面，添加两个管理入口
  - 更新添加/编辑商户流程，分为两步
- **代码优化**：
  - 优化数据库查询，只获取需要的字段
  - 改进错误处理和验证
  - 更新 API 文档

## Impact
- Affected specs: `admin-merchant-management` (修改)
- Affected code:
  - `All_Data_Connect/config/database.sql` - 添加新字段
  - `All_Data_Connect/routes/admin.js` - 重构商户 API
  - `Admin_GL/merchant-account.html` - 新建页面
  - `Admin_GL/merchant-info.html` - 新建页面
  - `Admin_GL/merchants.html` - 更新列表页面
  - `Admin_GL/js/admin.js` - 更新业务逻辑
  - `Admin_GL/js/api.js` - 更新 API 函数
- Breaking changes: 
  - **BREAKING**: 数据库结构变更，需要运行迁移脚本
  - **BREAKING**: API 接口变更，字段分离















