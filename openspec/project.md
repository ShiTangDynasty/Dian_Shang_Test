# Project Context

## Purpose
**淘淘购物** (Taotao Shopping) 是一个电商平台项目，包含三个主要模块：
- **用户前端** (`User_Date/`): 面向消费者的购物界面，包括首页、商品分类、商品详情、购物车、结算等功能
- **商家后台** (`Shopping_Date/`): 面向商家的管理界面，包括商品管理、店铺设置、订单管理等
- **管理后台** (`Admin_GL/`): 面向平台管理员的管理界面

项目目标是构建一个功能完整、用户体验良好的电商平台原型。

## Tech Stack
- **前端技术**: HTML5, CSS3, JavaScript (ES6+)
- **数据存储**: LocalStorage (浏览器本地存储)
- **样式方案**: 自定义CSS，使用CSS变量、Flexbox、Grid布局
- **无后端**: 当前为纯前端项目，所有数据存储在浏览器LocalStorage中

## Project Conventions

### Code Style
- **文件命名**: 使用kebab-case（如 `product-detail.html`, `admin.js`）
- **HTML结构**: 语义化标签，清晰的注释
- **CSS命名**: BEM风格结合功能命名（如 `.product-card`, `.info-card-header`）
- **JavaScript**: 
  - 使用函数式编程风格
  - 函数命名使用驼峰命名（如 `loadProductDetail`, `initCategoryPage`）
  - 变量命名清晰描述用途
- **代码组织**: 
  - HTML、CSS、JS分离
  - JS文件按功能模块划分（`main.js`, `data.js`, `auth.js`, `cart.js`）

### Architecture Patterns
- **模块化设计**: 功能按模块划分，每个模块有独立的JS文件
- **数据驱动**: 使用 `data.js` 统一管理数据结构和数据操作函数
- **事件驱动**: 使用事件监听和回调函数处理用户交互
- **响应式设计**: 使用媒体查询实现移动端适配
- **组件化思维**: 可复用的UI组件（如商品卡片、按钮、表单等）

### Testing Strategy
- **手动测试**: 当前主要通过浏览器手动测试功能
- **数据验证**: 在关键操作点添加数据验证和错误提示
- **用户体验测试**: 关注页面交互流畅性和视觉反馈

### Git Workflow
- **分支策略**: 主分支为 `main`，功能开发使用特性分支
- **提交规范**: 使用清晰的提交信息，描述修改内容
- **变更管理**: 使用OpenSpec管理功能变更和规范

## Domain Context

### 业务领域
- **电商平台**: 商品展示、购买、订单管理
- **用户角色**: 
  - 消费者：浏览商品、加入购物车、下单购买
  - 商家：发布商品、管理店铺、查看订单
  - 管理员：平台管理、数据统计

### 核心功能模块
1. **商品管理**: 商品发布、编辑、分类、规格管理（支持原价和售价）
2. **购物流程**: 商品浏览、搜索、筛选、排序、加入购物车、结算
3. **用户系统**: 登录、注册、个人信息管理、用户头像显示
4. **订单系统**: 订单创建、查看、状态管理
5. **店铺管理**: 店铺信息设置、Logo上传、账户管理、账户头像
6. **推荐系统**: 智能推荐算法（基于销量、评分、价格、库存）
7. **搜索功能**: 热门搜索词、搜索历史、搜索建议

### 数据结构
- **商品数据** (`productsData`): 包含商品基本信息、价格、库存、规格、评价等
- **分类数据** (`categoriesData`): 支持主分类和子分类的层级结构
- **用户数据**: 存储在LocalStorage，包括登录信息、购物车、订单等
- **商家数据**: 商家账户信息、店铺信息、商品列表

## Important Constraints
- **纯前端项目**: 无后端服务器，所有数据存储在浏览器LocalStorage
- **数据持久化**: 依赖浏览器LocalStorage，清除浏览器数据会丢失
- **单用户场景**: 当前设计为单用户使用，不支持多用户并发
- **浏览器兼容性**: 主要支持现代浏览器（Chrome、Firefox、Edge、Safari）

## External Dependencies
- **无外部依赖**: 项目不依赖任何外部库或框架
- **占位图片**: 使用 `via.placeholder.com` 作为商品图片占位符
- **字体**: 使用系统默认字体，无外部字体依赖

## 项目目录结构
```
Nine_Test/
├── User_Date/          # 用户前端
│   ├── index.html      # 首页
│   ├── category.html   # 分类页面
│   ├── product-detail.html  # 商品详情页
│   ├── cart.html       # 购物车
│   ├── checkout.html   # 结算页
│   ├── profile.html    # 个人信息页面
│   ├── login.html      # 登录页面
│   ├── register.html   # 注册页面
│   ├── search.html     # 搜索结果页
│   ├── css/
│   │   └── style.css   # 样式文件
│   └── js/
│       ├── main.js     # 主要逻辑
│       ├── data.js     # 数据管理
│       ├── auth.js     # 认证逻辑
│       └── cart.js     # 购物车逻辑
├── Shopping_Date/      # 商家后台
│   ├── products.html   # 商品管理
│   ├── product-add.html  # 商品发布
│   ├── settings.html   # 店铺设置
│   └── ...
├── Admin_GL/           # 管理后台
└── openspec/           # OpenSpec规范管理
    ├── project.md      # 项目上下文（本文件）
    ├── AGENTS.md       # AI助手指南
    ├── specs/          # 当前规范
    └── changes/        # 变更提案
```
