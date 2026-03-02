# OpenSpec 变更提案

## 提案信息

| 属性 | 值 |
|------|-----|
| **提案编号** | OP-2026-0014-MERCHANT-SPLIT |
| **提案日期** | 2026-01-13 |
| **提案人** | 系统 |
| **模块** | Admin_GL / 商户管理模块 |
| **变更类型** | 功能重构 / UI优化 |
| **优先级** | 高 |
| **状态** | 待评审 |

---

## 1. 变更概述

### 1.1 背景说明

当前商户管理模块存在以下问题：

1. **页面功能单一**：账户信息和店铺信息页面目前只有表单编辑功能，缺少列表展示和查询功能
2. **信息展示不清晰**：所有信息集中在一个页面，缺乏层次感
3. **页面间缺乏关联**：账户信息页面和店铺信息页面相互独立，切换不便
4. **操作效率低**：无法快速浏览和定位需要编辑的商户

### 1.2 目标状态

将商户管理模块重构为两个功能完整的页面：

**账户信息页面 (`merchant-account.html`)**
```
┌─────────────────────────────────────────────────────────┐
│ 商户账户管理                              [搜索框]       │
├─────────────────────────────────────────────────────────┤
│  [商户列表]  [账户信息]  [店铺信息]                      │
├─────────────────────────────────────────────────────────┤
│  商户ID | 登录账号 | 邮箱 | 头像 | 操作                  │
│  001    | shop001  | a@..| 👤 | [查看][编辑][删除]      │
│  002    | shop002  | b@..| 👤 | [查看][编辑][删除]      │
│  ...                                                  │
├─────────────────────────────────────────────────────────┤
│  [删除选中]                              [分页控件]      │
└─────────────────────────────────────────────────────────┘
```

**店铺信息页面 (`merchant-info.html`)**
```
┌─────────────────────────────────────────────────────────┐
│ 商户店铺管理                              [搜索框]       │
├─────────────────────────────────────────────────────────┤
│  [商户列表]  [账户信息]  [店铺信息]                      │
├─────────────────────────────────────────────────────────┤
│  商户ID | 店铺名称 | 联系人 | 电话 | 地址 | 操作         │
│  001    | 我的店铺 | 张三   | 138..| 北京 | [查看][编辑] │
│  002    | 你的店铺 | 李四   | 139..| 上海 | [查看][编辑] │
│  ...                                                  │
├─────────────────────────────────────────────────────────┤
│  [删除选中]                              [分页控件]      │
└─────────────────────────────────────────────────────────┘
```

### 1.3 页面逻辑关系

```
                    ┌─────────────────┐
                    │   商户列表页     │
                    │  (merchants)    │
                    └────────┬────────┘
                             │
              ┌──────────────┼──────────────┐
              │              │              │
              ▼              ▼              ▼
      ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
      │ 账户信息页面 │ │ 店铺信息页面 │ │  添加商户   │
      │ (account)   │ │  (info)     │ │  (add)      │
      └──────┬──────┘ └──────┬──────┘ └─────────────┘
             │               │
             │    ┌──────────┴──────────┐
             │    │     逻辑关联        │
             │    │ - URL参数传递ID     │
             │    │ - 快速切换标签      │
             │    │ - 同步数据更新      │
             │    └─────────────────────┘
             ▼
      ┌─────────────────────────────┐
      │ 详情/编辑弹窗 或 详情页      │
      └─────────────────────────────┘
```

### 1.4 预期收益

- ✅ **功能完整性**：两个页面都具有列表、查询、编辑、删除功能
- ✅ **信息分离清晰**：账户信息与店铺信息明确分离
- ✅ **操作效率高**：支持批量操作和快速定位
- ✅ **页面关联性强**：支持页面间快速切换和数据同步
- ✅ **用户体验一致**：与商品管理模块风格统一

---

## 2. 详细设计

### 2.1 账户信息页面 (`merchant-account.html`)

#### 2.1.1 展示字段

| 字段名 | 字段key | 类型 | 说明 |
|-------|--------|------|------|
| 商户ID | id | number | 系统自动生成 |
| 登录账号 | username | string | 唯一标识 |
| 登录邮箱 | email | string | 联系方式 |
| 商户头像 | avatar | image | 圆形头像展示 |
| 创建时间 | created_at | datetime | 注册时间 |
| 账户状态 | status | enum | 正常/禁用 |
| 操作 | - | action | 查看、编辑、删除 |

#### 2.1.2 功能需求

1. **列表展示**：以表格形式展示所有商户的账户信息
2. **搜索功能**：按登录账号、邮箱搜索
3. **分页功能**：支持前端分页（每页10/20/50条）
4. **状态筛选**：全部、正常、禁用
5. **批量操作**：批量删除选中商户
6. **单个操作**：查看详情、编辑账户、删除商户
7. **快速切换**：页面内快速切换到店铺信息页

#### 2.1.3 交互设计

- 点击"编辑"弹出账户信息编辑表单
- 点击"删除"弹出二次确认弹窗
- 点击商户头像可查看大图
- 列表项支持点击展开查看更多基本信息

### 2.2 店铺信息页面 (`merchant-info.html`)

#### 2.2.1 展示字段

| 字段名 | 字段key | 类型 | 说明 |
|-------|--------|------|------|
| 商户ID | id | number | 系统自动生成 |
| 店铺名称 | shop_name | string | 店铺展示名称 |
| 店铺logo | shop_logo | image | 品牌标识 |
| 店铺描述 | description | text | 简短描述 |
| 联系人 | contact_name | string | 负责人姓名 |
| 联系电话 | contact_phone | string | 联系电话 |
| 联系人邮箱 | contact_email | string | 联系邮箱 |
| 店铺地址 | full_address | string | 格式化地址 |
| 店铺评分 | rating | number | 0.00-5.00 |
| 粉丝量 | followers_count | number | 关注人数 |
| 操作 | - | action | 查看、编辑、删除 |

#### 2.2.2 功能需求

1. **列表展示**：以表格形式展示所有商户的店铺信息
2. **搜索功能**：按店铺名称、联系人搜索
3. **分页功能**：支持前端分页
4. **状态筛选**：全部、正常、禁用
5. **批量操作**：批量删除选中商户
6. **单个操作**：查看详情、编辑店铺、删除商户
7. **快速切换**：页面内快速切换到账户信息页

### 2.3 页面逻辑关联设计

#### 2.3.1 URL参数关联

```
# 从账户信息页跳转到店铺信息页（带商户ID）
merchant-info.html?id=123&from=account

# 从店铺信息页跳转到账户信息页（带商户ID）
merchant-account.html?id=123&from=info
```

#### 2.3.2 页面内切换标签

```html
<!-- 页面顶部标签切换 -->
<div class="page-tabs">
    <a href="merchants.html" class="tab-item">商户列表</a>
    <a href="merchant-account.html" class="tab-item active">账户信息</a>
    <a href="merchant-info.html" class="tab-item">店铺信息</a>
</div>
```

#### 2.3.3 数据同步机制

- 使用 localStorage 存储当前选中商户ID
- 页面间切换时自动传递选中商户ID
- 编辑保存后刷新列表数据

### 2.4 编辑弹窗设计

#### 2.4.1 账户信息编辑弹窗

```html
<!-- 账户信息编辑弹窗 -->
<div class="modal" id="accountEditModal">
    <div class="modal-content">
        <div class="modal-header">
            <h2>编辑账户信息</h2>
            <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
            <form id="accountEditForm">
                <input type="hidden" id="editMerchantId">

                <div class="avatar-group">
                    <label>商户头像</label>
                    <div class="avatar-preview">
                        <img id="editAvatarPreview" src="" alt="头像">
                    </div>
                    <input type="file" id="editAvatarInput" accept="image/*">
                </div>

                <div class="form-group">
                    <label>登录账号 <span class="required">*</span></label>
                    <input type="text" id="editUsername" required>
                </div>

                <div class="form-group">
                    <label>登录邮箱 <span class="required">*</span></label>
                    <input type="email" id="editEmail" required>
                </div>

                <div class="form-group">
                    <label>登录密码</label>
                    <input type="password" id="editPassword" placeholder="留空不修改">
                    <small>留空则不修改密码</small>
                </div>
            </form>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary">取消</button>
            <button class="btn btn-primary">保存</button>
        </div>
    </div>
</div>
```

#### 2.4.2 店铺信息编辑弹窗

```html
<!-- 店铺信息编辑弹窗 -->
<div class="modal" id="shopEditModal">
    <div class="modal-content modal-large">
        <div class="modal-header">
            <h2>编辑店铺信息</h2>
            <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
            <form id="shopEditForm">
                <input type="hidden" id="editMerchantId">

                <div class="form-row">
                    <div class="form-group">
                        <label>店铺名称 <span class="required">*</span></label>
                        <input type="text" id="editShopName" required>
                    </div>
                    <div class="form-group">
                        <label>店铺评分</label>
                        <input type="number" id="editRating" min="0" max="5" step="0.01">
                    </div>
                </div>

                <div class="form-group">
                    <label>店铺描述</label>
                    <textarea id="editDescription" rows="3"></textarea>
                </div>

                <div class="form-row">
                    <div class="form-group">
                        <label>联系人</label>
                        <input type="text" id="editContactName">
                    </div>
                    <div class="form-group">
                        <label>联系电话</label>
                        <input type="tel" id="editContactPhone">
                    </div>
                </div>

                <div class="form-row">
                    <div class="form-group">
                        <label>联系人邮箱</label>
                        <input type="email" id="editContactEmail">
                    </div>
                    <div class="form-group">
                        <label>粉丝量</label>
                        <input type="number" id="editFollowersCount" min="0">
                    </div>
                </div>

                <div class="form-group">
                    <label>店铺地址</label>
                    <div class="address-selector">
                        <select id="editProvince" onchange="onProvinceChange('edit')">
                            <option value="">-- 请选择省份 --</option>
                        </select>
                        <select id="editCity" onchange="onCityChange('edit')" disabled>
                            <option value="">-- 请选择城市 --</option>
                        </select>
                        <select id="editDistrict" disabled>
                            <option value="">-- 请选择区县 --</option>
                        </select>
                    </div>
                    <input type="text" id="editAddressDetail" placeholder="请输入详细地址">
                </div>
            </form>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary">取消</button>
            <button class="btn btn-primary">保存</button>
        </div>
    </div>
</div>
```

### 2.5 查看详情弹窗设计

#### 2.5.1 账户详情弹窗

```html
<!-- 账户详情弹窗 -->
<div class="modal" id="accountViewModal">
    <div class="modal-content">
        <div class="modal-header">
            <h2>账户详情</h2>
            <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
            <div class="detail-card">
                <div class="detail-avatar">
                    <img id="viewAvatar" src="" alt="头像">
                </div>
                <div class="detail-info">
                    <div class="detail-item">
                        <label>商户ID</label>
                        <span id="viewId"></span>
                    </div>
                    <div class="detail-item">
                        <label>登录账号</label>
                        <span id="viewUsername"></span>
                    </div>
                    <div class="detail-item">
                        <label>登录邮箱</label>
                        <span id="viewEmail"></span>
                    </div>
                    <div class="detail-item">
                        <label>账户状态</label>
                        <span id="viewStatus"></span>
                    </div>
                    <div class="detail-item">
                        <label>注册时间</label>
                        <span id="viewCreatedAt"></span>
                    </div>
                </div>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="switchToShopInfo()">查看店铺信息</button>
            <button class="btn btn-primary" onclick="editCurrentMerchant()">编辑</button>
        </div>
    </div>
</div>
```

#### 2.5.2 店铺详情弹窗

```html
<!-- 店铺详情弹窗 -->
<div class="modal" id="shopViewModal">
    <div class="modal-content modal-large">
        <div class="modal-header">
            <h2>店铺详情</h2>
            <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
            <div class="detail-card">
                <div class="detail-section">
                    <h3>基本信息</h3>
                    <div class="detail-grid">
                        <div class="detail-item">
                            <label>店铺名称</label>
                            <span id="viewShopName"></span>
                        </div>
                        <div class="detail-item">
                            <label>店铺评分</label>
                            <span id="viewRating"></span>
                        </div>
                        <div class="detail-item">
                            <label>粉丝量</label>
                            <span id="viewFollowers"></span>
                        </div>
                    </div>
                    <div class="detail-item full-width">
                        <label>店铺描述</label>
                        <span id="viewDescription"></span>
                    </div>
                </div>

                <div class="detail-section">
                    <h3>联系方式</h3>
                    <div class="detail-grid">
                        <div class="detail-item">
                            <label>联系人</label>
                            <span id="viewContactName"></span>
                        </div>
                        <div class="detail-item">
                            <label>联系电话</label>
                            <span id="viewContactPhone"></span>
                        </div>
                        <div class="detail-item">
                            <label>联系人邮箱</label>
                            <span id="viewContactEmail"></span>
                        </div>
                    </div>
                </div>

                <div class="detail-section">
                    <h3>店铺地址</h3>
                    <div class="detail-item full-width">
                        <span id="viewAddress"></span>
                    </div>
                </div>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="switchToAccountInfo()">查看账户信息</button>
            <button class="btn btn-primary" onclick="editCurrentMerchant()">编辑</button>
        </div>
    </div>
</div>
```

---

## 3. 数据结构设计

### 3.1 账户信息数据结构

```typescript
interface MerchantAccount {
    id: number;
    username: string;
    email: string;
    avatar?: string;
    status: 'active' | 'disabled';
    created_at: string;
    last_login_at?: string;
}
```

### 3.2 店铺信息数据结构

```typescript
interface MerchantShopInfo {
    id: number;
    shop_name: string;
    shop_logo?: string;
    description?: string;
    contact_name?: string;
    contact_phone?: string;
    contact_email?: string;
    rating: number;
    followers_count: number;
    address: {
        province: string;
        province_code: string;
        city: string;
        city_code: string;
        district: string;
        district_code: string;
        detail: string;
    };
}
```

---

## 4. API接口设计

### 4.1 账户信息相关API

| 接口端点 | 方法 | 功能 |
|---------|------|------|
| `/api/admin/merchants/accounts/list` | GET | 获取账户信息列表（支持分页、搜索） |
| `/api/admin/merchants/:id/account` | GET | 获取单个商户账户信息 |
| `/api/admin/merchants/:id/account` | PUT | 更新商户账户信息 |
| `/api/admin/merchants/:id/account/password` | PUT | 仅更新密码 |
| `/api/admin/merchants/:id/account/avatar` | PUT | 仅更新头像 |

### 4.2 店铺信息相关API

| 接口端点 | 方法 | 功能 |
|---------|------|------|
| `/api/admin/merchants/shops/list` | GET | 获取店铺信息列表（支持分页、搜索） |
| `/api/admin/merchants/:id/shop` | GET | 获取单个商户店铺信息 |
| `/api/admin/merchants/:id/shop` | PUT | 更新商户店铺信息 |

---

## 5. 影响分析

### 5.1 受影响组件

| 组件类型 | 文件 | 影响程度 | 变更内容 |
|---------|------|---------|---------|
| HTML页面 | merchant-account.html | 🔴 高 | 完整重构 |
| HTML页面 | merchant-info.html | 🔴 高 | 完整重构 |
| JavaScript | admin.js | 🔴 高 | 新增列表、弹窗逻辑 |
| JavaScript | api.js | 🟡 中 | 新增API函数 |
| CSS | style.css | 🟡 中 | 新增列表、弹窗样式 |
| 后端路由 | admin.js | 🟡 中 | 新增列表API |
| 后端路由 | merchants.js | 🟡 中 | 拆分接口 |

### 5.2 风险评估

| 风险类型 | 风险描述 | 可能性 | 影响 | 应对措施 |
|---------|---------|-------|------|---------|
| 数据一致性 | 账户和店铺信息不同步 | 中 | 高 | 使用事务保证原子性 |
| 回归风险 | 现有商户列表功能受影响 | 低 | 中 | 完整回归测试 |
| 性能 | 大数据量列表渲染 | 中 | 中 | 虚拟滚动/分页优化 |

### 5.3 回滚计划

如需回滚：
1. 恢复原 merchant-account.html 和 merchant-info.html
2. 恢复原 admin.js 中的 init 函数
3. 回滚 CSS 样式变更

回滚时间预估：1小时

---

## 6. 实现计划

### 6.1 任务分解

| 任务ID | 任务名称 | 负责人 | 工时估计 | 依赖 |
|-------|---------|-------|---------|------|
| TASK-001 | 更新CSS样式（列表、弹窗） | AI | 1小时 | - |
| TASK-002 | 新增API函数 | AI | 30分钟 | - |
| TASK-003 | 重构账户信息页面 | AI | 2小时 | TASK-001, TASK-002 |
| TASK-004 | 重构店铺信息页面 | AI | 2小时 | TASK-001, TASK-002 |
| TASK-005 | 新增页面关联逻辑 | AI | 1小时 | TASK-003, TASK-004 |
| TASK-006 | 更新后端API | AI | 1小时 | - |
| TASK-007 | 完整回归测试 | 人工 | 2小时 | TASK-003~TASK-006 |

### 6.2 里程碑

| 里程碑 | 目标 | 预计完成时间 |
|-------|------|-------------|
| M1 | CSS样式更新完成 | T+1小时 |
| M2 | API函数开发完成 | T+1.5小时 |
| M3 | 账户信息页面重构完成 | T+3.5小时 |
| M4 | 店铺信息页面重构完成 | T+5.5小时 |
| M5 | 页面关联逻辑完成 | T+6.5小时 |
| M6 | 后端API更新完成 | T+7.5小时 |
| M7 | 回归测试通过 | T+9.5小时 |

---

## 7. 测试计划

### 7.1 测试范围

| 测试类型 | 测试内容 | 预期结果 |
|---------|---------|---------|
| 功能测试 | 账户信息列表展示 | 正常展示所有账户信息 |
| 功能测试 | 店铺信息列表展示 | 正常展示所有店铺信息 |
| 功能测试 | 搜索功能 | 支持按关键字搜索 |
| 功能测试 | 分页功能 | 正常分页跳转 |
| 功能测试 | 编辑账户信息 | 成功保存并更新列表 |
| 功能测试 | 编辑店铺信息 | 成功保存并更新列表 |
| 功能测试 | 删除商户 | 成功删除并刷新列表 |
| 功能测试 | 页面切换 | 从账户页可跳转到店铺页 |
| 功能测试 | 数据同步 | 编辑后数据保持一致 |
| 兼容性测试 | 各浏览器正常 | Chrome/Edge/Firefox正常 |

### 7.2 测试用例

| 用例ID | 用例名称 | 测试步骤 | 预期结果 |
|--------|---------|---------|---------|
| TC-001 | 账户列表展示 | 打开 merchant-account.html | 显示所有商户账户信息 |
| TC-002 | 账户搜索 | 输入关键字搜索 | 只显示匹配的商户 |
| TC-003 | 账户编辑 | 点击编辑，修改信息并保存 | 信息更新，列表刷新 |
| TC-004 | 账户删除 | 点击删除并确认 | 商户删除，列表刷新 |
| TC-005 | 店铺列表展示 | 打开 merchant-info.html | 显示所有商户店铺信息 |
| TC-006 | 店铺搜索 | 输入关键字搜索 | 只显示匹配的商户 |
| TC-007 | 店铺编辑 | 点击编辑，修改信息并保存 | 信息更新，列表刷新 |
| TC-008 | 页面切换 | 点击"查看店铺信息"按钮 | 跳转到店铺信息页 |
| TC-009 | URL参数传递 | 从账户页带ID跳转到店铺页 | 自动选中对应商户 |

---

## 8. 验收标准

- [ ] 账户信息页面以列表形式展示，支持搜索、分页
- [ ] 店铺信息页面以列表形式展示，支持搜索、分页
- [ ] 两个页面都支持编辑、删除操作
- [ ] 页面间可以通过标签快速切换
- [ ] 页面间可以通过URL参数传递商户ID
- [ ] 编辑保存后数据保持一致
- [ ] 回归测试全部通过
- [ ] 代码符合现有代码规范

---

## 9. 附件

### 9.1 参考资源

- 商品管理模块列表页面（products.html）
- 用户管理模块列表页面（users.html）
- 现有商户列表页面（merchants.html）

### 9.2 变更日志

| 版本 | 日期 | 变更内容 | 作者 |
|-----|------|---------|------|
| 1.0 | 2026-01-13 | 初始提案 | AI |
