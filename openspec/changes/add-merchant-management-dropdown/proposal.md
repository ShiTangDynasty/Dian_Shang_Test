# Change: 为商户管理添加下拉框选择账户信息和店铺信息

## Why
当前商户列表页面的操作列使用两个独立的按钮（"账户"和"信息"）来跳转到不同的管理页面。为了提升用户体验和界面整洁度，需要将这两个操作合并为一个下拉框，用户可以通过下拉菜单选择要管理的模块（账户信息或店铺信息），然后跳转到相应的页面。

这样的改进可以：
- 减少操作列的按钮数量，使界面更加简洁
- 提供更清晰的操作分组
- 改善移动端的用户体验（下拉框比多个按钮更节省空间）
- 保持功能的完整性和易用性

## What Changes
- **前端页面更新**：
  - 更新 `Admin_GL/merchants.html`，将"账户"和"信息"两个按钮替换为一个下拉框
  - 下拉框包含两个选项："账户信息"和"店铺信息"
- **JavaScript 功能**：
  - 在 `Admin_GL/js/admin.js` 中更新 `renderMerchants()` 函数
  - 添加下拉框选择处理逻辑，根据选择跳转到相应页面
- **样式优化**：
  - 在 `Admin_GL/css/style.css` 中添加下拉框样式
  - 确保下拉框在桌面端和移动端都有良好的显示效果

## Impact
- Affected specs: `admin-merchant-management` (修改)
- Affected code:
  - `Admin_GL/merchants.html` - 更新操作列结构（如果需要）
  - `Admin_GL/js/admin.js` - 更新商户列表渲染逻辑
  - `Admin_GL/css/style.css` - 添加下拉框样式
- Breaking changes: 无（仅UI改进，功能保持不变）















