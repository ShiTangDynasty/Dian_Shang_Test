## 1. 后端 API 实现
- [x] 1.1 实现商户列表查询 API (GET /api/admin/merchants)
- [x] 1.2 实现商户详情查询 API (GET /api/admin/merchants/:id)
- [x] 1.3 实现商户创建 API (POST /api/admin/merchants)
- [x] 1.4 实现商户更新 API (PUT /api/admin/merchants/:id)
- [x] 1.5 实现商户删除 API (DELETE /api/admin/merchants/:id)
- [x] 1.6 实现商户用户名唯一性检查 API (GET /api/admin/merchants/check-username/:username)
- [x] 1.7 添加数据验证和错误处理
- [x] 1.8 实现密码加密存储

## 2. 前端 API 函数
- [x] 2.1 在 api.js 中添加 getMerchantsListAPI 函数
- [x] 2.2 在 api.js 中添加 getMerchantDetailAPI 函数
- [x] 2.3 在 api.js 中添加 createMerchantAPI 函数
- [x] 2.4 在 api.js 中添加 updateMerchantAPI 函数
- [x] 2.5 在 api.js 中添加 deleteMerchantAPI 函数
- [x] 2.6 在 api.js 中添加 checkMerchantUsernameAvailabilityAPI 函数

## 3. 前端业务逻辑更新
- [x] 3.1 更新 initMerchantsPage 函数使用 API
- [x] 3.2 更新 loadMerchants 函数使用 API
- [x] 3.3 更新 saveMerchant 函数使用 API
- [x] 3.4 更新 deleteMerchantConfirm 函数使用 API
- [x] 3.5 更新 performMerchantSearch 函数使用 API
- [x] 3.6 更新 applyMerchantFilters 函数使用 API
- [x] 3.7 添加加载状态和错误处理
- [x] 3.8 添加 Toast 通知

## 4. 代码清理
- [x] 4.1 在 data.js 中标记旧的商户管理函数为废弃
- [x] 4.2 更新注释说明迁移到 API

## 5. 测试和验证
- [ ] 5.1 测试商户列表加载
- [ ] 5.2 测试商户创建
- [ ] 5.3 测试商户编辑
- [ ] 5.4 测试商户删除
- [ ] 5.5 测试搜索和筛选功能
- [ ] 5.6 测试错误处理

