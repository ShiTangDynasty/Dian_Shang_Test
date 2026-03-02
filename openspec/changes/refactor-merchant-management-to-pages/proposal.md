# Change: 将商户管理从弹窗改为独立页面

## Why
当前商户管理使用弹窗（modal）方式进行添加和编辑，用户体验不够好，且与用户管理的页面跳转方式不一致。为了保持界面一致性和提供更好的用户体验，需要将添加商户和编辑商户改为跳转到独立页面。

## What Changes
- **创建新页面**：
  - 创建 `add-merchant.html` - 添加商户页面
  - 创建 `edit-merchant.html` - 编辑商户页面
- **更新商户列表页面**：
  - 将"添加商户"按钮从弹窗调用改为跳转链接
  - 将"编辑"按钮从弹窗调用改为跳转链接
- **移除弹窗代码**：
  - 移除 `merchants.html` 中的商户弹窗 HTML
  - 移除 `admin.js` 中的 `showAddMerchantModal`、`closeMerchantModal` 等弹窗相关函数
- **实现页面逻辑**：
  - 在 `add-merchant.html` 中实现添加商户表单
  - 在 `edit-merchant.html` 中实现编辑商户表单（从 URL 参数获取商户 ID）
  - 实现表单提交和验证逻辑

## Impact
- Affected specs: `admin-merchant-management` (修改)
- Affected code:
  - `Admin_GL/merchants.html` - 移除弹窗，改为链接
  - `Admin_GL/add-merchant.html` - 新建页面
  - `Admin_GL/edit-merchant.html` - 新建页面
  - `Admin_GL/js/admin.js` - 移除弹窗函数，添加页面初始化函数
- Breaking changes: 无（功能保持不变，只是交互方式改变）















