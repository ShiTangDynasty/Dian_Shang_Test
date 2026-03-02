# Change: 为添加用户页面添加密码确认字段

## Why
当前添加用户页面缺少密码确认字段，但验证逻辑要求如果填写了密码，必须填写密码确认。这导致用户在添加用户时，即使填写了密码，也会收到"请确认密码"的错误提示，因为页面上没有密码确认输入框。

## What Changes
- 在添加用户页面添加密码确认输入框（与编辑用户页面保持一致）
- 更新 `handleSaveUser` 函数以包含密码确认字段的值
- 确保密码确认字段的实时验证功能正常工作
- 添加密码可见性切换功能

## Impact
- Affected specs: `admin-user-management` (需要新增或修改)
- Affected code:
  - `Admin_GL/add-user.html` - 添加密码确认输入框
  - `Admin_GL/js/admin.js` - 更新 `handleSaveUser` 函数以包含密码确认字段
















