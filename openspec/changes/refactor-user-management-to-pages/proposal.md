# Change: 用户管理操作改为独立页面

## Why

当前用户管理的新增和编辑操作使用弹窗模式，用户体验不够直观，且在小屏幕上操作不便。需要将新增和编辑用户操作改为独立的页面，提供更好的操作体验和空间布局，同时添加返回按钮方便导航。

## What Changes

- **ADDED**: 新增用户页面 (`Admin_GL/add-user.html`)
  - 独立的用户添加表单页面
  - 包含返回按钮，返回用户列表页面
  - 表单验证和提交功能

- **ADDED**: 编辑用户页面 (`Admin_GL/edit-user.html`)
  - 独立的用户编辑表单页面
  - 包含返回按钮，返回用户列表页面
  - 根据 URL 参数加载用户数据
  - 表单验证和更新功能

- **MODIFIED**: 用户列表页面 (`Admin_GL/users.html`)
  - 移除用户添加/编辑弹窗
  - "添加用户"按钮改为跳转到 `add-user.html`
  - "编辑"按钮改为跳转到 `edit-user.html?id={userId}`
  - 移除弹窗相关的 HTML 和 JavaScript

- **MODIFIED**: 用户管理逻辑 (`Admin_GL/js/admin.js`)
  - 移除 `showAddUserModal()` 函数
  - 移除 `editUser()` 函数中的弹窗逻辑
  - 移除 `closeUserModal()` 函数
  - 移除 `saveUser()` 函数（逻辑移至新页面）
  - 添加页面初始化函数用于新页面

- **ADDED**: 页面样式
  - 表单页面布局样式
  - 返回按钮样式
  - 响应式设计

## Impact

- **Affected specs**: 
  - `admin-user-management` (需要更新 UI 交互规范)

- **Affected code**:
  - `Admin_GL/users.html` - 移除弹窗，更新按钮链接
  - `Admin_GL/add-user.html` - 新增页面
  - `Admin_GL/edit-user.html` - 新增页面
  - `Admin_GL/js/admin.js` - 更新用户管理逻辑
  - `Admin_GL/css/style.css` - 可能需要添加表单页面样式

- **User Experience**:
  - 提供更清晰的操作流程
  - 更好的移动端体验
  - 更直观的页面导航

















