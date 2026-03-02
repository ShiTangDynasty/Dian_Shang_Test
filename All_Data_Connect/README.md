# 淘淘购物后端服务

## 项目简介

这是淘淘购物电商平台的后端服务，基于 Node.js + Express + MySQL 开发。

## 技术栈

- **Node.js**: JavaScript 运行时
- **Express**: Web 框架
- **MySQL**: 关系型数据库
- **bcryptjs**: 密码加密
- **jsonwebtoken**: JWT 认证
- **dotenv**: 环境变量管理

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env`，并修改数据库配置：

```bash
cp .env.example .env
```

编辑 `.env` 文件，修改数据库连接信息。

### 3. 创建数据库

执行 `config/database.sql` 文件创建数据库和表结构：

```bash
mysql -u root -p < config/database.sql
```

或者使用 MySQL 客户端工具导入 `config/database.sql` 文件。

### 4. 启动服务

开发模式（使用 nodemon，自动重启）：
```bash
npm run dev
```

生产模式：
```bash
npm start
```

服务将在 `http://localhost:3000` 启动。

## 项目结构

```
All_Data_Connect/
├── config/              # 配置文件
│   ├── database.js     # 数据库连接配置
│   └── database.sql    # 数据库表结构
├── routes/             # 路由文件
│   ├── auth.js         # 认证路由
│   ├── users.js        # 用户路由
│   ├── products.js     # 商品路由
│   ├── categories.js   # 分类路由
│   ├── cart.js         # 购物车路由
│   ├── orders.js       # 订单路由
│   ├── merchants.js    # 商家路由
│   └── admin.js        # 管理员路由
├── server.js            # 服务器入口文件
├── package.json         # 项目配置
├── .env                 # 环境变量（不提交到Git）
└── README.md            # 项目说明
```

## API 文档

详细的 API 接口文档请查看根目录的 `后端基础框架_api接口文档.md` 文件。

## 数据库设计

数据库包含以下主要表：

- `users` - 用户表
- `merchants` - 商家表
- `products` - 商品表
- `categories` - 分类表
- `cart_items` - 购物车表
- `orders` - 订单表
- `order_items` - 订单商品表
- `product_reviews` - 商品评价表
- `user_addresses` - 收货地址表
- `admins` - 管理员表

详细表结构请查看 `config/database.sql` 文件。

## 开发注意事项

1. **环境变量**: 不要将 `.env` 文件提交到 Git，敏感信息应使用环境变量管理
2. **数据库连接**: 确保 MySQL 服务已启动，数据库已创建
3. **JWT Secret**: 生产环境必须修改 JWT_SECRET 为强随机字符串
4. **密码加密**: 所有密码使用 bcrypt 加密存储
5. **SQL 注入防护**: 使用参数化查询，不要拼接 SQL 字符串

## 测试接口

启动服务后，可以访问健康检查接口：

```bash
curl http://localhost:3000/health
```

## 开发进度

项目开发进度请查看根目录的 `项目开发进度.md` 文件。

## 许可证

ISC





















