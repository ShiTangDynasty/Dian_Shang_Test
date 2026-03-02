# Change: Migrate auth to backend (DB) and optimize login/register UI

## Why
- 现有部分用户仍使用前端 LocalStorage 旧逻辑，导致密码未加密、登录失败。
- 需要统一改为后端 MySQL + bcrypt + JWT 的注册/登录流程，并让前端登录/注册页调用后端 API。
- 顺带优化登录/注册页体验（校验、加载态、错误提示、成功跳转），降低出错率。

## What Changes
- 后端：巩固 `POST /auth/register`、`POST /auth/login`、`GET /auth/me`（JWT）全流程，确保使用 MySQL+bcrypt，校验用户名/邮箱唯一，返回结构稳定。
- 前端：`login.html` / `register.html` 接入后端 API，新增校验、加载态、错误提示、成功跳转/预填用户名。
- 文档/配置：更新配置说明中关于 `.env` 的必备项（JWT、DB）、测试指引。

## Impact
- Affected specs: `backend-auth`, `user-frontend`
- Affected code (预计):
  - `All_Data_Connect/routes/auth.js`
  - `All_Data_Connect/config/database.js`（如需）
  - `User_Date/login.html`
  - `User_Date/register.html`
  - `User_Date/js/auth.js` / `User_Date/js/api.js`（如需）
  - 相关文档：API、快速开始/重新注册指南



















