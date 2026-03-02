# Change: 管理员用户数据管理 API

## Why

当前管理员后台的用户管理功能（添加、编辑、删除用户）使用的是前端 LocalStorage，数据无法持久化且无法在多设备间同步。需要将用户管理功能切换到后端数据库，使管理员能够通过 API 对用户数据进行完整的 CRUD 操作，确保数据的一致性和安全性。

## What Changes

- **ADDED**: 后端管理员用户管理 API 接口
  - `GET /api/admin/users` - 获取用户列表（支持分页、搜索、筛选）
  - `GET /api/admin/users/:id` - 获取单个用户详情
  - `POST /api/admin/users` - 创建新用户
  - `PUT /api/admin/users/:id` - 更新用户信息（包括状态、密码等）
  - `DELETE /api/admin/users/:id` - 删除用户（软删除或硬删除）

- **MODIFIED**: 前端管理员用户管理页面
  - 将 `Admin_GL/js/data.js` 中的 LocalStorage 操作替换为后端 API 调用
  - 更新 `Admin_GL/js/admin.js` 中的用户管理函数，使用新的 API
  - 添加 API 请求函数到 `Admin_GL/js/api.js`

- **ADDED**: 管理员权限验证中间件
  - 确保只有管理员可以访问用户管理 API
  - 验证管理员 token 的有效性

## Impact

- **Affected specs**: 
  - `admin-user-management` (新增能力)
  - `backend-auth` (需要扩展管理员认证)

- **Affected code**:
  - `All_Data_Connect/routes/admin.js` - 新增用户管理路由
  - `All_Data_Connect/routes/auth.js` - 可能需要扩展认证中间件
  - `Admin_GL/js/api.js` - 新增用户管理 API 函数
  - `Admin_GL/js/admin.js` - 更新用户管理逻辑
  - `Admin_GL/js/data.js` - 保留但标记为废弃（或移除用户相关函数）

- **Database**: 
  - 使用现有的 `users` 表
  - 可能需要添加 `deleted_at` 字段支持软删除（可选）

















