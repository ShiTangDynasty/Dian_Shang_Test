## 1. 后端 API 实现

- [x] 1.1 在 `All_Data_Connect/routes/admin.js` 中添加用户管理路由
  - [x] `GET /api/admin/users` - 列表查询（分页、搜索、筛选）
  - [x] `GET /api/admin/users/:id` - 获取单个用户详情
  - [x] `POST /api/admin/users` - 创建用户
  - [x] `PUT /api/admin/users/:id` - 更新用户信息
  - [x] `DELETE /api/admin/users/:id` - 删除用户

- [x] 1.2 实现管理员权限验证中间件
  - [x] 验证请求中的管理员 token
  - [x] 确保只有管理员可以访问这些接口

- [x] 1.3 实现输入验证和错误处理
  - [x] 用户名、邮箱唯一性检查
  - [x] 密码强度验证（创建时）
  - [x] 状态值验证
  - [x] 返回友好的错误信息

## 2. 前端 API 封装

- [x] 2.1 在 `Admin_GL/js/api.js` 中添加用户管理 API 函数
  - [x] `getUsersListAPI(params)` - 获取用户列表
  - [x] `getUserDetailAPI(id)` - 获取用户详情
  - [x] `createUserAPI(userData)` - 创建用户
  - [x] `updateUserAPI(id, userData)` - 更新用户
  - [x] `deleteUserAPI(id)` - 删除用户

- [x] 2.2 处理 API 错误和加载状态
  - [x] 统一的错误提示
  - [x] 加载状态管理

## 3. 前端业务逻辑更新

- [x] 3.1 更新 `Admin_GL/js/admin.js` 中的用户管理函数
  - [x] `loadUsers()` - 改为调用后端 API
  - [x] `saveUser()` - 改为调用创建/更新 API
  - [x] `deleteUserConfirm()` - 改为调用删除 API
  - [x] `editUser()` - 改为从后端获取用户详情

- [x] 3.2 更新搜索和筛选功能
  - [x] 搜索功能改为后端搜索
  - [x] 分页功能改为后端分页

- [x] 3.3 移除或标记废弃 `Admin_GL/js/data.js` 中的用户相关函数
  - [x] `getAllUsers()` - 已标记废弃（保留用于首页统计兼容）
  - [x] `addUser()` - 已标记废弃
  - [x] `updateUser()` - 已标记废弃
  - [x] `deleteUser()` - 已标记废弃

## 4. 测试和验证

- [ ] 4.1 测试后端 API
  - [ ] 测试用户列表查询（分页、搜索）
  - [ ] 测试用户创建
  - [ ] 测试用户更新（包括密码更新）
  - [ ] 测试用户删除
  - [ ] 测试权限验证（非管理员无法访问）

- [ ] 4.2 测试前端功能
  - [ ] 测试用户列表加载
  - [ ] 测试添加用户
  - [ ] 测试编辑用户
  - [ ] 测试删除用户
  - [ ] 测试搜索和筛选
  - [ ] 测试错误处理

## 5. 文档更新

- [ ] 5.1 更新 API 文档（如有）
- [ ] 5.2 更新代码注释

