# 前端 API 连接说明

## 概述

用户注册、登录和个人信息管理功能已连接到后端数据库，不再使用 localStorage 存储用户数据。

## 已修改的文件

### 1. 新增文件
- `User_Date/js/api.js` - API 请求封装文件

### 2. 修改的文件
- `User_Date/js/auth.js` - 用户认证函数（改为调用后端 API）
- `User_Date/js/main.js` - 登录和注册处理函数（改为异步）
- `User_Date/register.html` - 注册页面（引入 api.js）
- `User_Date/login.html` - 登录页面（引入 api.js，支持 URL 参数填充用户名）
- `User_Date/profile-edit.html` - 个人信息编辑页面（引入 api.js，改为异步保存）

## API 配置

### 基础 URL
```javascript
const API_BASE_URL = 'http://localhost:3000/api';
```

**注意**: 如果后端服务运行在其他端口或地址，需要修改 `User_Date/js/api.js` 中的 `API_BASE_URL`。

## 功能说明

### 1. 用户注册
- **文件**: `User_Date/register.html`
- **API**: `POST /api/auth/register`
- **功能**: 
  - 前端验证（用户名长度、密码长度、邮箱格式、密码一致性）
  - 调用后端 API 注册用户
  - 注册成功后跳转到登录页面，并自动填充用户名

### 2. 用户登录
- **文件**: `User_Date/login.html`
- **API**: `POST /api/auth/login`
- **功能**:
  - 调用后端 API 登录
  - 登录成功后保存 Token 到 localStorage
  - 保存用户信息到 localStorage
  - 支持从 URL 参数填充用户名（用于注册后跳转）

### 3. 更新个人信息
- **文件**: `User_Date/profile-edit.html`
- **API**: `PUT /api/users/profile`
- **功能**:
  - 调用后端 API 更新用户信息
  - 需要 Token 认证
  - 更新成功后同步更新本地用户信息

## Token 管理

- **存储位置**: `localStorage.getItem('authToken')`
- **使用方式**: 自动添加到所有需要认证的 API 请求头中
- **清除**: 退出登录时自动清除

## 错误处理

所有 API 调用都包含错误处理：
- 网络错误：提示"网络错误，请检查后端服务是否运行"
- 服务器错误：显示服务器返回的错误信息
- 验证错误：显示具体的验证失败原因

## 使用前准备

### 1. 确保后端服务运行
```bash
cd All_Data_Connect
npm start
```

### 2. 检查 API 地址
确认 `User_Date/js/api.js` 中的 `API_BASE_URL` 与后端服务地址一致。

### 3. 测试连接
1. 打开注册页面：`User_Date/register.html`
2. 填写信息并注册
3. 检查后端控制台是否有请求日志
4. 检查数据库是否有新用户记录

## 注意事项

1. **CORS 配置**: 确保后端已配置 CORS，允许前端域名访问
2. **Token 安全**: Token 存储在 localStorage，注意 XSS 攻击防护
3. **错误提示**: 所有错误都会通过 Toast 提示用户
4. **加载状态**: 提交按钮在请求过程中会显示加载状态，防止重复提交

## 测试步骤

1. **测试注册**:
   - 访问注册页面
   - 填写用户名、邮箱、密码
   - 点击注册
   - 应该跳转到登录页面，用户名已自动填充

2. **测试登录**:
   - 使用注册的账号登录
   - 检查是否成功跳转到首页
   - 检查用户信息是否显示在页面顶部

3. **测试更新个人信息**:
   - 登录后进入个人信息页面
   - 点击编辑
   - 修改用户名或邮箱
   - 保存后检查是否更新成功

## 故障排除

### 问题：注册/登录失败，提示"网络错误"
**解决方案**:
1. 检查后端服务是否运行
2. 检查 `API_BASE_URL` 是否正确
3. 检查浏览器控制台是否有 CORS 错误

### 问题：登录后 Token 未保存
**解决方案**:
1. 检查后端登录接口是否返回 token
2. 检查浏览器控制台是否有错误
3. 检查 localStorage 是否被禁用

### 问题：更新个人信息失败
**解决方案**:
1. 检查是否已登录（Token 是否存在）
2. 检查后端认证中间件是否正常工作
3. 检查后端更新接口是否正常

---

**更新日期**: 2026-01-06  
**版本**: 1.0.0



















