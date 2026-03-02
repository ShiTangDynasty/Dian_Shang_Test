## 1. 实现 Toast 通知系统
- [x] 1.1 在 `Admin_GL/users.html` 中添加 toast 容器 HTML 结构
- [x] 1.2 在 `Admin_GL/css/style.css` 中添加 toast 样式（成功、错误、警告、信息）
- [x] 1.3 在 `Admin_GL/js/admin.js` 中实现 `showToast(message, type, duration)` 函数
- [x] 1.4 实现 toast 自动消失和手动关闭功能
- [x] 1.5 支持多个 toast 同时显示（堆叠效果）

## 2. 实现确认弹窗组件
- [x] 2.1 在 `Admin_GL/users.html` 中添加确认弹窗 HTML 结构
- [x] 2.2 在 `Admin_GL/css/style.css` 中添加确认弹窗样式（模态框、按钮、动画）
- [x] 2.3 在 `Admin_GL/js/admin.js` 中实现 `showConfirmDialog(options)` 函数
- [x] 2.4 支持 Promise 返回确认/取消结果

## 3. 更新用户管理操作流程
- [x] 3.1 修改 `saveUser()` 函数，添加保存前的确认弹窗
- [x] 3.2 修改 `deleteUserConfirm()` 函数，使用自定义确认弹窗
- [x] 3.3 修改 `showUserMessage()` 函数，使用 toast 通知替换 alert
- [x] 3.4 确保所有操作结果都显示 toast（包括取消操作）

## 4. 测试和优化
- [x] 4.1 测试保存用户时的确认弹窗和 toast 通知
- [x] 4.2 测试删除用户时的确认弹窗和 toast 通知
- [x] 4.3 测试取消操作时的 toast 通知
- [x] 4.4 测试多个 toast 同时显示的效果
- [x] 4.5 优化动画效果和响应式布局

