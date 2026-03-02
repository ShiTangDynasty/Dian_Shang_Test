## Change: 管理员后台登录接入后端数据库与 JWT 鉴权

## Why
- 目前管理员后台登录（`Admin_GL/login.html`）仅使用浏览器 `localStorage` 中的固定账号密码（如 `admin/admin123`），无法与后端数据库与统一 JWT 鉴权对齐。
- 需要让管理员登录与普通用户一样走后端 API 和数据库，便于统一权限控制、安全审计和后续扩展（多管理员、角色权限等）。

## What Changes
- 为管理员新增后端登录能力：实现 `POST /api/admin/login`，使用 MySQL `admins` 表和 bcrypt 校验密码，成功后签发 JWT。
- 为管理员前端后台（`Admin_GL/*`）增加 API 封装（`adminLoginAPI`），登录时调用后端接口并保存管理员专用 token（`adminAuthToken`）与当前管理员信息。
- 调整管理员登录态判断与退出逻辑，逐步从纯 `localStorage` 模拟账号迁移为基于 JWT 的真实鉴权，同时保持对现有前端页面的兼容。

## Impact
- Affected specs:
  - `backend-auth`（扩展管理员登录子能力）
  - `admin-frontend`（新增管理员前端登录对接能力）
- Affected code:
  - 后端：`All_Data_Connect/routes/admin.js`、`All_Data_Connect/config/database.sql`（如需补充 `admins` 表字段/索引说明）。
  - 管理员前端：`Admin_GL/login.html`、`Admin_GL/js/admin.js`、`Admin_GL/js/api.js`（新建）、`Admin_GL/js/data.js`（登录状态与当前管理员信息读写逻辑）。


















