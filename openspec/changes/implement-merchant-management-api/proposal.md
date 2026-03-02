# Change: 实现商户管理后端 API 并连接前端

## Why
当前商户管理功能仅使用前端 localStorage 存储数据，无法持久化且无法与其他系统集成。需要实现完整的后端 API，将商户数据存储到数据库，并更新前端代码以使用后端 API。

## What Changes
- **后端 API 实现**：
  - 实现商户列表查询 API（支持分页、搜索、筛选）
  - 实现商户详情查询 API
  - 实现商户创建 API
  - 实现商户更新 API
  - 实现商户删除 API
  - 实现商户用户名唯一性检查 API
- **前端代码更新**：
  - 在 `api.js` 中添加商户管理相关 API 函数
  - 更新 `admin.js` 中的商户管理函数，从 localStorage 迁移到后端 API
  - 更新 `data.js`，标记旧的 localStorage 函数为废弃
  - 添加错误处理和加载状态
- **数据库集成**：
  - 使用现有的 `merchants` 表
  - 实现密码加密存储
  - 实现数据验证和错误处理

## Impact
- Affected specs: `admin-merchant-management` (新增)
- Affected code:
  - `All_Data_Connect/routes/merchants.js` - 实现完整的商户管理 API
  - `Admin_GL/js/api.js` - 添加商户管理 API 函数
  - `Admin_GL/js/admin.js` - 更新商户管理函数使用 API
  - `Admin_GL/js/data.js` - 标记旧函数为废弃
- Breaking changes: 无（向后兼容，保留 localStorage 函数但标记为废弃）















