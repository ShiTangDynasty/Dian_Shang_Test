# Change: Ensure profile page shows backend user info after login

## Why
- 用户反馈“个人信息也没有显示”，说明登录后未能正确拉取/展示后端数据库里的用户资料。
- 需要确保个人中心页面用 JWT 调用 `/auth/me`，并在 Token 失效或未登录时给出明确提示/跳转。

## What Changes
- 前端：`profile.html` 和公共用户状态逻辑接入 `/auth/me`，统一展示用户名、邮箱、用户ID、注册时间；Token 失效时清理本地状态并引导重新登录。
- 体验：增加加载/占位、错误提示；确保顶部栏与侧边栏信息同步更新。
- 文档/测试：补充验证步骤（登录后进入个人信息页应看到后端返回的数据）。

## Impact
- Affected specs: `user-frontend`
- Affected code（预计）: `User_Date/profile.html`, `User_Date/js/auth.js`, 可能的通用 UI 提示/状态处理

















