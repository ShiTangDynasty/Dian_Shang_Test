# Change: 管理员退出登录弹窗提示

## Why
当前管理员退出登录功能使用原生的 `confirm()` 弹窗，用户体验不够友好，且与系统中已有的美观确认弹窗组件不一致。需要统一使用 `showConfirmDialog()` 函数来提供更好的用户体验。

## What Changes
- 将 `handleAdminLogout()` 函数从使用原生 `confirm()` 改为使用 `showConfirmDialog()` 确认弹窗
- 确保所有管理员页面都包含确认弹窗的 HTML 结构
- 统一退出登录相关函数的命名规范

## Impact
- Affected specs: `admin-auth` (需要新增或修改)
- Affected code:
  - `Admin_GL/js/admin.js` - `handleAdminLogout()` 函数
  - `Admin_GL/index.html` - 添加确认弹窗 HTML 结构
  - `Admin_GL/users.html` - 确认弹窗 HTML 结构已存在
  - `Admin_GL/merchants.html` - 需要确认弹窗 HTML 结构
  - `Admin_GL/products.html` - 需要确认弹窗 HTML 结构
  - `Admin_GL/edit-user.html` - 确认弹窗 HTML 结构已存在
  - `Admin_GL/add-user.html` - 确认弹窗 HTML 结构已存在
















