# OpenSpec 变更提案

## 提案信息

| 属性 | 值 |
|------|-----|
| **提案编号** | OP-2026-0013-MERCHANT |
| **提案日期** | 2026-01-13 |
| **提案人** | 系统 |
| **模块** | Admin_GL / 商户管理模块 |
| **变更类型** | UI重构 / 导航结构优化 |
| **优先级** | 中 |
| **状态** | 待评审 |

---

## 1. 变更概述

### 1.1 背景说明

当前商户管理模块在侧边栏中以扁平化结构呈现，账户信息（merchant-account.html）和店铺信息（merchant-info.html）作为独立入口与商户列表平级。这种结构存在以下问题：

1. **导航逻辑不清晰**：账户信息和店铺信息应该是商户的子级内容，而非独立模块
2. **用户体验不一致**：与商品管理模块（下拉菜单结构）风格不统一
3. **操作路径冗长**：需要多次页面跳转才能到达目标页面

### 1.2 目标状态

将商户管理模块改为层级化下拉菜单结构，与商品管理模块保持一致的设计模式：

```
商户管理 ▼
├── 商户列表 (merchants.html)
├── 账户信息 (merchant-account.html)
└── 店铺信息 (merchant-info.html)
```

### 1.3 预期收益

- ✅ 导航结构更加清晰，符合用户心智模型
- ✅ 与现有商品管理模块保持UI一致性
- ✅ 减少用户认知负担，提高操作效率
- ✅ 符合KISS原则：简洁直观的导航结构

---

## 2. 当前状态分析

### 2.1 当前导航结构

```html
<nav class="sidebar-nav">
    <a href="index.html" class="nav-item">
        <span class="nav-icon">📊</span>
        <span class="nav-text">首页概览</span>
    </a>
    <a href="users.html" class="nav-item">
        <span class="nav-icon">👥</span>
        <span class="nav-text">用户管理</span>
    </a>
    <a href="merchants.html" class="nav-item active">
        <span class="nav-icon">🏪</span>
        <span class="nav-text">商户管理</span>
    </a>
    <a href="products.html" class="nav-item">
        <span class="nav-icon">📦</span>
        <span class="nav-text">商品管理</span>
    </a>
</nav>
```

### 2.2 受影响的页面

| 序号 | 文件 | 当前状态 | 变更需求 |
|------|------|----------|----------|
| 1 | index.html | 侧边栏导航 | 更新商户管理为下拉菜单 |
| 2 | users.html | 侧边栏导航 | 更新商户管理为下拉菜单 |
| 3 | merchants.html | 侧边栏导航（当前页） | 更新商户管理为下拉菜单 |
| 4 | products.html | 侧边栏导航 | 更新商户管理为下拉菜单 |
| 5 | add-merchant.html | 侧边栏导航 | 更新商户管理为下拉菜单 |
| 6 | edit-merchant.html | 侧边栏导航 | 更新商户管理为下拉菜单 |
| 7 | merchant-account.html | 侧边栏导航 | 更新商户管理为下拉菜单（当前页高亮） |
| 8 | merchant-info.html | 侧边栏导航 | 更新商户管理为下拉菜单（当前页高亮） |

### 2.3 商品管理模块参考实现

商品管理已采用下拉菜单结构，是本次变更的最佳参考：

```html
<!-- 商品管理下拉菜单参考结构 -->
<a href="products.html" class="nav-item has-submenu active">
    <span class="nav-icon">📦</span>
    <span class="nav-text">商品管理</span>
    <span class="submenu-arrow">▼</span>
</a>
<ul class="submenu">
    <li><a href="products.html" class="submenu-item active">商品列表</a></li>
    <li><a href="add-product.html" class="submenu-item">发布商品</a></li>
</ul>
```

---

## 3. 变更设计

### 3.1 导航结构设计

#### 3.1.1 侧边栏菜单结构

```html
<!-- 商户管理下拉菜单 -->
<li class="nav-item-wrapper">
    <a href="merchants.html" class="nav-item has-submenu">
        <span class="nav-icon">🏪</span>
        <span class="nav-text">商户管理</span>
        <span class="submenu-arrow">▼</span>
    </a>
    <ul class="submenu">
        <li>
            <a href="merchants.html" class="submenu-item" data-page="merchants">
                商户列表
            </a>
        </li>
        <li>
            <a href="merchant-account.html" class="submenu-item" data-page="merchant-account">
                账户信息
            </a>
        </li>
        <li>
            <a href="merchant-info.html" class="submenu-item" data-page="merchant-info">
                店铺信息
            </a>
        </li>
    </ul>
</li>
```

#### 3.1.2 激活状态管理

每个页面需要根据当前页面设置正确的激活状态：

| 当前页面 | 父菜单激活 | 子菜单激活 |
|----------|-----------|-----------|
| merchants.html | ✅ | 商户列表 |
| merchant-account.html | ✅ | 账户信息 |
| merchant-info.html | ✅ | 店铺信息 |

### 3.2 CSS样式设计

#### 3.2.1 新增样式类

```css
/* 侧边栏子菜单样式 */
.nav-item-wrapper {
    position: relative;
}

.nav-item.has-submenu {
    cursor: pointer;
    justify-content: space-between;
}

.nav-item.has-submenu .submenu-arrow {
    font-size: 12px;
    transition: transform 0.3s ease;
}

.nav-item.has-submenu.active .submenu-arrow {
    transform: rotate(180deg);
}

.submenu {
    list-style: none;
    padding: 0;
    margin: 0;
    background-color: rgba(0, 0, 0, 0.1);
    display: none;
    overflow: hidden;
}

.submenu.expanded {
    display: block;
}

.submenu-item {
    display: block;
    padding: 12px 24px 12px 48px;
    color: rgba(255, 255, 255, 0.7);
    text-decoration: none;
    transition: all 0.2s ease;
    border-left: 3px solid transparent;
}

.submenu-item:hover {
    background-color: rgba(255, 255, 255, 0.1);
    color: #fff;
}

.submenu-item.active {
    background-color: rgba(255, 255, 255, 0.15);
    color: #fff;
    border-left-color: #4CAF50;
}
```

### 3.3 JavaScript交互逻辑

```javascript
// 子菜单展开/折叠逻辑
function initSubmenuToggle() {
    const submenuParents = document.querySelectorAll('.nav-item.has-submenu');

    submenuParents.forEach(parent => {
        parent.addEventListener('click', function(e) {
            e.preventDefault();
            const submenu = this.nextElementSibling;
            const isExpanded = submenu.classList.contains('expanded');

            // 折叠所有子菜单
            document.querySelectorAll('.submenu').forEach(menu => {
                menu.classList.remove('expanded');
            });
            document.querySelectorAll('.nav-item.has-submenu').removeClass('active');

            // 如果之前是折叠状态，则展开当前子菜单
            if (!isExpanded) {
                submenu.classList.add('expanded');
                this.classList.add('active');
            }
        });
    });

    // 页面加载时自动展开当前页面对应的子菜单
    const currentPage = getCurrentPageName();
    const activeSubmenuItem = document.querySelector(`.submenu-item[data-page="${currentPage}"]`);

    if (activeSubmenuItem) {
        const parentItem = activeSubmenuItem.closest('.submenu');
        const parentLink = parentItem.previousElementSibling;

        parentItem.classList.add('expanded');
        parentLink.classList.add('active');
    }
}

function getCurrentPageName() {
    const path = window.location.pathname;
    const pageName = path.substring(path.lastIndexOf('/') + 1);
    return pageName.replace('.html', '');
}
```

### 3.4 页面激活状态注入

在每个页面中，通过内联脚本设置当前页面状态：

```html
<script>
    // 在页面加载时设置激活状态
    window.addEventListener('DOMContentLoaded', function() {
        // 设置商户管理子菜单激活状态
        const currentPage = 'merchant-account'; // 根据实际页面修改
        setActiveSubmenuState('merchants', currentPage);
    });

    function setActiveSubmenuState(parentPage, childPage) {
        // 移除所有激活状态
        document.querySelectorAll('.nav-item, .submenu-item').forEach(item => {
            item.classList.remove('active');
        });

        // 激活父菜单
        const parentLink = document.querySelector(`.nav-item[href="${parentPage}.html"]`);
        if (parentLink) {
            parentLink.classList.add('active');
            // 展开子菜单
            const submenu = parentLink.nextElementSibling;
            if (submenu && submenu.classList.contains('submenu')) {
                submenu.classList.add('expanded');
            }
        }

        // 激活子菜单
        const childItem = document.querySelector(`.submenu-item[data-page="${childPage}"]`);
        if (childItem) {
            childItem.classList.add('active');
        }
    }
</script>
```

---

## 4. 影响分析

### 4.1 受影响组件

| 组件类型 | 文件 | 影响程度 | 变更内容 |
|---------|------|---------|---------|
| HTML模板 | 8个页面文件 | 🔴 高 | 导航菜单结构重构 |
| CSS样式 | css/style.css | 🟡 中 | 新增子菜单样式 |
| JavaScript | js/admin.js | 🟡 中 | 新增子菜单交互逻辑 |
| 用户培训 | 无 | 🟢 低 | UI变更，自助适应 |

### 4.2 风险评估

| 风险类型 | 风险描述 | 可能性 | 影响 | 应对措施 |
|---------|---------|-------|------|---------|
| 兼容性 | 旧浏览器不支持CSS transition | 低 | 低 | 不影响核心功能 |
| 性能 | 子菜单动画影响渲染 | 低 | 低 | 优化CSS属性 |
| 可访问性 | 键盘导航支持 | 中 | 中 | 添加tabindex和focus样式 |
| 回归风险 | 现有功能受影响 | 低 | 中 | 完整回归测试 |

### 4.3 回滚计划

如需回滚：
1. 恢复原始HTML导航结构
2. 移除新增的CSS样式
3. 移除新增的JavaScript代码

回滚时间预估：30分钟

---

## 5. 实现计划

### 5.1 任务分解

| 任务ID | 任务名称 | 负责人 | 工时估计 | 依赖 |
|-------|---------|-------|---------|------|
| TASK-001 | 更新 css/style.css 添加子菜单样式 | AI | 30分钟 | - |
| TASK-002 | 更新 js/admin.js 添加交互逻辑 | AI | 30分钟 | TASK-001 |
| TASK-003 | 更新 index.html 导航结构 | AI | 10分钟 | TASK-001, TASK-002 |
| TASK-004 | 更新 users.html 导航结构 | AI | 10分钟 | TASK-001, TASK-002 |
| TASK-005 | 更新 merchants.html 导航结构 | AI | 10分钟 | TASK-001, TASK-002 |
| TASK-006 | 更新 products.html 导航结构 | AI | 10分钟 | TASK-001, TASK-002 |
| TASK-007 | 更新 add-merchant.html 导航结构 | AI | 10分钟 | TASK-001, TASK-002 |
| TASK-008 | 更新 edit-merchant.html 导航结构 | AI | 10分钟 | TASK-001, TASK-002 |
| TASK-009 | 更新 merchant-account.html 导航结构 | AI | 10分钟 | TASK-001, TASK-002 |
| TASK-010 | 更新 merchant-info.html 导航结构 | AI | 10分钟 | TASK-001, TASK-002 |
| TASK-011 | 完整回归测试 | 人工 | 30分钟 | TASK-003~TASK-010 |

### 5.2 里程碑

| 里程碑 | 目标 | 预计完成时间 |
|-------|------|-------------|
| M1 | 样式和交互逻辑开发完成 | T+1小时 |
| M2 | 所有页面导航结构更新完成 | T+2小时 |
| M3 | 回归测试通过 | T+2.5小时 |
| M4 | 变更上线 | T+3小时 |

---

## 6. 测试计划

### 6.1 测试范围

| 测试类型 | 测试内容 | 预期结果 |
|---------|---------|---------|
| 功能测试 | 子菜单展开/折叠 | 正常展开/折叠 |
| 功能测试 | 点击子菜单跳转 | 正常跳转到对应页面 |
| 功能测试 | 页面加载时自动展开 | 当前页面对应子菜单自动展开 |
| 样式测试 | 不同分辨率下样式正常 | 响应式布局正常 |
| 兼容性测试 | Chrome/Edge/Firefox正常 | 所有主流浏览器正常 |
| 回归测试 | 现有功能不受影响 | 所有功能正常 |

### 6.2 测试用例

| 用例ID | 用例名称 | 测试步骤 | 预期结果 |
|--------|---------|---------|---------|
| TC-001 | 子菜单展开 | 点击"商户管理"父菜单 | 子菜单展开显示 |
| TC-002 | 子菜单折叠 | 再次点击"商户管理"父菜单 | 子菜单折叠隐藏 |
| TC-003 | 子菜单导航 | 点击"账户信息"子菜单 | 跳转到 merchant-account.html，激活状态正确 |
| TC-004 | 状态持久化 | 刷新页面 | 当前激活状态保持 |
| TC-005 | 互斥展开 | 点击"商品管理"父菜单 | 商户管理子菜单折叠，商品管理子菜单展开 |

---

## 7. 验收标准

- [ ] 所有页面导航结构更新为下拉菜单样式
- [ ] 子菜单展开/折叠动画流畅
- [ ] 当前页面激活状态正确显示
- [ ] 与商品管理模块样式一致
- [ ] 回归测试全部通过
- [ ] 代码符合现有代码规范

---

## 8. 附件

### 8.1 参考资源

- 商品管理模块实现（products.html）
- 商品管理下拉菜单样式（css/style.css）
- 商品管理交互逻辑（js/admin.js）

### 8.2 变更日志

| 版本 | 日期 | 变更内容 | 作者 |
|-----|------|---------|------|
| 1.0 | 2026-01-13 | 初始提案 | AI |
