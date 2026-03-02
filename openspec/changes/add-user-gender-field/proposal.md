# Change: 添加用户性别字段

## Why
为了完善用户信息管理，需要为用户添加性别字段，使管理员能够记录和管理用户的性别信息，提升用户数据的完整性。

## What Changes
- 在数据库 `users` 表中添加 `gender` 字段（ENUM 类型：male, female, other, unknown）
- 更新后端 API，支持创建和更新用户时设置性别
- 更新用户列表和详情 API，返回性别信息
- 更新前端表单，添加性别选择控件
- 更新用户列表页面，显示性别信息

## Impact
- Affected specs: `admin-user-management`
- Affected code:
  - `All_Data_Connect/routes/admin.js` - 用户管理 API
  - `Admin_GL/users.html` - 用户列表页面
  - `Admin_GL/add-user.html` - 添加用户页面
  - `Admin_GL/edit-user.html` - 编辑用户页面
  - `Admin_GL/js/admin.js` - 前端业务逻辑
- Breaking changes: 无（新增字段，向后兼容）

















