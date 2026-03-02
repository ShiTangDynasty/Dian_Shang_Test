# Change: 添加个人信息编辑页面

## Why
当前个人信息页面只提供查看功能，用户无法编辑个人信息。需要添加一个独立的编辑页面，允许用户修改用户名、邮箱等基本信息，提升用户体验和功能完整性。

## What Changes
- **新增编辑页面**：创建 `profile-edit.html` 个人信息编辑页面
- **编辑表单**：提供用户名、邮箱等字段的编辑表单
- **数据验证**：添加表单验证逻辑，确保数据有效性
- **数据保存**：实现保存功能，更新 LocalStorage 中的用户数据
- **页面跳转**：从个人信息页面的"编辑"按钮跳转到编辑页面
- **返回功能**：编辑页面提供返回个人信息页面的功能
- **样式设计**：设计编辑页面的样式，与个人信息页面保持一致的设计风格

## Impact
- Affected specs: `user-frontend` (用户前端)
- Affected code:
  - `User_Date/profile.html` - 修改 `editProfile()` 函数，跳转到编辑页面
  - `User_Date/profile-edit.html` - 新建编辑页面
  - `User_Date/css/style.css` - 添加编辑页面样式
  - `User_Date/js/auth.js` - 添加用户信息更新函数
  - `User_Date/js/main.js` - 添加编辑页面初始化逻辑（如需要）





















