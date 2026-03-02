# 后端基础框架 API 接口文档

## 基础信息

**Base URL**: `http://localhost:3000/api`  
**Content-Type**: `application/json`  
**认证方式**: JWT Token (Bearer Token)

## 通用响应格式

### 成功响应
```json
{
    "success": true,
    "message": "操作成功",
    "data": {}
}
```

### 错误响应
```json
{
    "success": false,
    "message": "错误信息"
}
```

## 接口列表

### 1. 用户认证接口

#### 1.1 用户注册
- **URL**: `/api/auth/register`
- **Method**: `POST`
- **Auth**: 不需要

**请求参数**:
```json
{
    "username": "testuser",
    "email": "test@example.com",
    "password": "123456"
}
```

**响应示例**:
```json
{
    "success": true,
    "message": "注册成功",
    "data": {
        "id": 1,
        "username": "testuser",
        "email": "test@example.com"
    }
}
```

#### 1.2 用户登录
- **URL**: `/api/auth/login`
- **Method**: `POST`
- **Auth**: 不需要

**请求参数**:
```json
{
    "usernameOrEmail": "testuser",
    "password": "123456"
}
```

**响应示例**:
```json
{
    "success": true,
    "message": "登录成功",
    "data": {
        "user": {
            "id": 1,
            "username": "testuser",
            "email": "test@example.com"
        },
        "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
}
```

#### 1.3 获取当前用户信息
- **URL**: `/api/auth/me`
- **Method**: `GET`
- **Auth**: 需要 (Header: `Authorization: Bearer {token}`)

**响应示例**:
```json
{
    "success": true,
    "data": {
        "id": 1,
        "username": "testuser",
        "email": "test@example.com",
        "avatar": null,
        "phone": null,
        "status": "active",
        "created_at": "2024-01-01T00:00:00.000Z"
    }
}
```

---

### 2. 用户信息接口

#### 2.1 获取用户信息
- **URL**: `/api/users/profile`
- **Method**: `GET`
- **Auth**: 需要

**响应示例**: 同 `/api/auth/me`

#### 2.2 更新用户信息
- **URL**: `/api/users/profile`
- **Method**: `PUT`
- **Auth**: 需要

**请求参数**:
```json
{
    "username": "newname",
    "email": "newemail@example.com",
    "phone": "13800138000",
    "avatar": "https://example.com/avatar.jpg"
}
```

**响应示例**:
```json
{
    "success": true,
    "message": "更新成功",
    "data": {
        "id": 1,
        "username": "newname",
        "email": "newemail@example.com",
        "phone": "13800138000",
        "avatar": "https://example.com/avatar.jpg"
    }
}
```

---

### 3. 商品接口

#### 3.1 获取商品列表
- **URL**: `/api/products`
- **Method**: `GET`
- **Auth**: 不需要

**查询参数**:
- `page`: 页码（默认: 1）
- `limit`: 每页数量（默认: 20）
- `category_id`: 分类ID
- `keyword`: 关键词搜索
- `min_price`: 最低价格
- `max_price`: 最高价格
- `sort_by`: 排序字段（created_at, price, sales, rating）
- `order`: 排序方向（ASC, DESC）

**请求示例**:
```
GET /api/products?page=1&limit=20&category_id=1&sort_by=price&order=ASC
```

**响应示例**:
```json
{
    "success": true,
    "data": {
        "products": [
            {
                "id": 1,
                "merchant_id": 1,
                "name": "iPhone 15 Pro Max",
                "subtitle": "全新A17 Pro芯片，钛金属设计",
                "price": 9999.00,
                "original_price": 10999.00,
                "stock": 50,
                "sales": 1250,
                "rating": 4.80,
                "images": "[\"https://example.com/img1.jpg\"]",
                "specs": "{\"color\":[\"黑色\",\"白色\"]}"
            }
        ],
        "pagination": {
            "page": 1,
            "limit": 20,
            "total": 100,
            "totalPages": 5
        }
    }
}
```

#### 3.2 获取商品详情
- **URL**: `/api/products/:id`
- **Method**: `GET`
- **Auth**: 不需要

**响应示例**:
```json
{
    "success": true,
    "data": {
        "id": 1,
        "merchant_id": 1,
        "name": "iPhone 15 Pro Max",
        "description": "商品详细描述...",
        "price": 9999.00,
        "original_price": 10999.00,
        "stock": 50,
        "sales": 1250,
        "rating": 4.80,
        "reviews_count": 89,
        "images": "[\"https://example.com/img1.jpg\"]",
        "specs": "{\"color\":[\"黑色\",\"白色\"],\"storage\":[\"256GB\",\"512GB\"]}",
        "reviews": [
            {
                "id": 1,
                "user_id": 1,
                "user_name": "张三",
                "rating": 5,
                "content": "非常满意！",
                "created_at": "2024-01-15T00:00:00.000Z"
            }
        ]
    }
}
```

---

### 4. 分类接口

#### 4.1 获取分类列表
- **URL**: `/api/categories`
- **Method**: `GET`
- **Auth**: 不需要

**响应示例**:
```json
{
    "success": true,
    "data": [
        {
            "id": 1,
            "name": "电子产品",
            "parent_id": null,
            "icon": "📱",
            "children": [
                {
                    "id": 2,
                    "name": "手机",
                    "parent_id": 1,
                    "children": []
                }
            ]
        }
    ]
}
```

---

### 5. 购物车接口

#### 5.1 获取购物车
- **URL**: `/api/cart`
- **Method**: `GET`
- **Auth**: 需要

**响应示例**:
```json
{
    "success": true,
    "data": [
        {
            "id": 1,
            "user_id": 1,
            "product_id": 1,
            "quantity": 2,
            "selected_specs": "{\"color\":\"黑色\",\"storage\":\"256GB\"}",
            "name": "iPhone 15 Pro Max",
            "price": 9999.00,
            "original_price": 10999.00,
            "images": "[\"https://example.com/img1.jpg\"]",
            "stock": 50
        }
    ]
}
```

#### 5.2 添加商品到购物车
- **URL**: `/api/cart`
- **Method**: `POST`
- **Auth**: 需要

**请求参数**:
```json
{
    "product_id": 1,
    "quantity": 2,
    "selected_specs": {
        "color": "黑色",
        "storage": "256GB"
    }
}
```

#### 5.3 更新购物车商品数量
- **URL**: `/api/cart/:id`
- **Method**: `PUT`
- **Auth**: 需要

**请求参数**:
```json
{
    "quantity": 3
}
```

#### 5.4 删除购物车商品
- **URL**: `/api/cart/:id`
- **Method**: `DELETE`
- **Auth**: 需要

---

### 6. 订单接口

#### 6.1 获取订单列表
- **URL**: `/api/orders`
- **Method**: `GET`
- **Auth**: 需要

**查询参数**:
- `status`: 订单状态（pending, paid, shipping, completed, cancelled, refunded）
- `page`: 页码
- `limit`: 每页数量

**响应示例**:
```json
{
    "success": true,
    "data": [
        {
            "id": 1,
            "order_number": "ORD20240115001",
            "user_id": 1,
            "total_price": 19998.00,
            "shipping_fee": 0.00,
            "status": "pending",
            "address_name": "张三",
            "address_phone": "13800138000",
            "province": "北京市",
            "city": "北京市",
            "district": "朝阳区",
            "address_detail": "某某街道123号",
            "items": [
                {
                    "id": 1,
                    "product_id": 1,
                    "product_name": "iPhone 15 Pro Max",
                    "price": 9999.00,
                    "quantity": 2
                }
            ],
            "created_at": "2024-01-15T00:00:00.000Z"
        }
    ]
}
```

#### 6.2 获取订单详情
- **URL**: `/api/orders/:id`
- **Method**: `GET`
- **Auth**: 需要

#### 6.3 创建订单
- **URL**: `/api/orders`
- **Method**: `POST`
- **Auth**: 需要

**请求参数**:
```json
{
    "address_id": 1,
    "cart_item_ids": [1, 2, 3]
}
```

**响应示例**:
```json
{
    "success": true,
    "message": "订单创建成功",
    "data": {
        "order_id": 1,
        "order_number": "ORD20240115001",
        "total_price": 19998.00
    }
}
```

---

## 错误码说明

| HTTP状态码 | 说明 |
|-----------|------|
| 200 | 请求成功 |
| 201 | 创建成功 |
| 400 | 请求参数错误 |
| 401 | 未认证或Token无效 |
| 403 | 无权限 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |

## 认证说明

需要认证的接口，需要在请求头中添加：
```
Authorization: Bearer {token}
```

Token 通过登录接口获取，有效期为 7 天。

## 注意事项

1. 所有时间字段使用 ISO 8601 格式
2. JSON 字段（images, specs, selected_specs）在数据库中存储为 JSON 字符串，返回时需要解析
3. 价格字段使用 DECIMAL 类型，保留2位小数
4. 分页从第1页开始
5. 所有接口都支持 CORS

## 更新日期
最后更新：2024-01-XX





















