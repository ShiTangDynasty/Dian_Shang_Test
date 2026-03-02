## 1. 创建添加商户页面
- [x] 1.1 创建 add-merchant.html 页面结构
- [x] 1.2 实现商户添加表单（参考 add-user.html）
- [x] 1.3 实现表单验证逻辑
- [x] 1.4 实现表单提交处理（调用 createMerchantAPI）
- [x] 1.5 添加返回按钮和导航

## 2. 创建编辑商户页面
- [x] 2.1 创建 edit-merchant.html 页面结构
- [x] 2.2 实现商户编辑表单（参考 edit-user.html）
- [x] 2.3 实现从 URL 参数获取商户 ID
- [x] 2.4 实现加载商户数据（调用 getMerchantDetailAPI）
- [x] 2.5 实现表单提交处理（调用 updateMerchantAPI）
- [x] 2.6 添加返回按钮和导航

## 3. 更新商户列表页面
- [x] 3.1 将"添加商户"按钮改为链接（跳转到 add-merchant.html）
- [x] 3.2 将"编辑"按钮改为链接（跳转到 edit-merchant.html?id=xxx）
- [x] 3.3 移除商户弹窗 HTML 代码
- [x] 3.4 移除弹窗相关的 JavaScript 函数

## 4. 代码清理
- [x] 4.1 移除 admin.js 中的 showAddMerchantModal 函数
- [x] 4.2 移除 admin.js 中的 closeMerchantModal 函数
- [x] 4.3 移除 admin.js 中的 editMerchant 函数（改为直接跳转）
- [x] 4.4 更新 saveMerchant 函数（已替换为 handleSaveMerchant 和 handleUpdateMerchant）

## 5. 测试和验证
- [ ] 5.1 测试添加商户页面功能
- [ ] 5.2 测试编辑商户页面功能
- [ ] 5.3 测试表单验证
- [ ] 5.4 测试返回导航
- [ ] 5.5 验证弹窗代码已完全移除

