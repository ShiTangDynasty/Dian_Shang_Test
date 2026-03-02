## 1. 后端：管理员登录能力
- [ ] 1.1 数据库：在 `admins` 表中确认或补充用于登录的字段（`username`/`email`、`password`、`status`、`role`、`created_at` 等），并在 `All_Data_Connect/config/database.sql` 中注明。
- [ ] 1.2 路由：在 `All_Data_Connect/routes/admin.js` 中实现 `POST /api/admin/login`，使用 MySQL 查询管理员记录，并用 bcrypt 校验密码（支持早期明文数据的兼容逻辑）。
- [ ] 1.3 JWT：管理员登录成功后，签发带有 `id/username/role/type=admin` 的 JWT，使用与用户一致的 `JWT_SECRET` 与 `JWT_EXPIRES_IN`，并返回 `{ admin, token }`。
- [ ] 1.4 错误处理：对管理员不存在、密码错误、账号禁用、服务器异常等情况返回明确的 4xx/5xx 与错误信息。

## 2. 管理员前端：登录对接后端
- [ ] 2.1 新建 `Admin_GL/js/api.js`，封装 `ADMIN_API_BASE_URL` 和 `adminLoginAPI`，并在 `Admin_GL/login.html` 中引入。
- [ ] 2.2 改造 `Admin_GL/js/admin.js` 中的 `handleAdminLogin`，改为异步调用 `adminLoginAPI`，根据响应保存 `adminAuthToken` 和 `currentAdmin`，并保持原来的跳转行为。
- [ ] 2.3 登录态管理：在 `Admin_GL/js/data.js` 中为管理员增加/调整获取与清理登录态的工具函数（如 `isAdminLoggedIn`、`setCurrentAdmin`、`adminLogout`），保证使用 token 存储并兼容现有逻辑。
- [ ] 2.4 退出登录：确认所有管理员退出入口调用的 `adminLogout` 能正确清理 token 和当前管理员信息，并跳回登录页。

## 3. 测试与文档
- [ ] 3.1 后端测试：通过 Postman / PowerShell 脚本调用 `/api/admin/login`，覆盖成功、账号不存在、密码错误、账号禁用等场景。
- [ ] 3.2 前端测试：从浏览器访问 `Admin_GL/login.html`，使用数据库中的管理员账号登录，验证能进入后台首页且 `localStorage` 中保存了 `adminAuthToken` 与 `currentAdmin`。
- [ ] 3.3 文档更新：在 `All_Data_Connect/API测试报告.md` 与前端说明文档中补充“管理员登录”一节，描述接口路径、字段、返回结构和如何创建管理员账号。


















