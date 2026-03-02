# OpenSpec 变更提案

**提案编号**: OP-2026-01-15-ui-improvements

**提案日期**: 2026-01-15

**申请人**: 管理员

**优先级**: 中等

**状态**: 待实施

---

## 1. 变更概述

优化添加商户账户页面的 UI/UX 问题：
- 返回按钮样式调整，使其更简洁协调
- 移除密码框中多余的"眼睛"图标，仅保留切换按钮
- 增强左边页面布局的颜色对比度

---

## 2. 背景与目标

### 背景
用户反馈当前页面存在以下视觉问题：
1. 返回按钮样式过于突出，与页面整体风格不协调
2. 密码框包含双重眼睛图标（自带的眼睛 + 切换按钮），视觉冗余
3. 左边页面布局颜色过浅，层次感不足

### 目标
1. 返回按钮样式简化，去掉渐变背景和突出边框
2. 移除密码框中的 `eye-open` SVG 图标，仅保留切换按钮
3. 调整左侧区域颜色，增加对比度和视觉层次

---

## 3. 详细方案

### 3.1 返回按钮样式优化

**当前问题**：
- 使用渐变背景 `linear-gradient(135deg, #667eea 0%, #764ba2 100%)`
- 带有阴影效果 `box-shadow`
- 颜色过于突出

**优化方案**：
- 使用简洁的纯色背景
- 移除渐变和阴影
- 使用与页面主色调一致的配色

**修改文件**: `Admin_GL/add-account.html`

**修改位置**: `<style>` 标签内的 `.back-link` 样式

**修改内容**:
```css
/* 优化前 */
.back-link {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--text-secondary);
    text-decoration: none;
    font-size: 14px;
    padding: 8px 16px;
    border-radius: 8px;
    transition: all 0.2s ease;
    background: var(--bg-secondary);
    border: 1px solid var(--border-color);
}

.back-link:hover {
    background: var(--bg-hover);
    color: var(--text-primary);
    border-color: var(--primary-color);
}

/* 优化后 */
.back-link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--text-secondary);
    text-decoration: none;
    font-size: 14px;
    padding: 6px 12px;
    border-radius: 6px;
    transition: all 0.2s ease;
    background: transparent;
    border: 1px solid transparent;
}

.back-link:hover {
    background: var(--bg-secondary);
    color: var(--primary-color);
    border-color: var(--border-color);
}
```

### 3.2 密码框眼睛图标移除

**当前问题**：
- 密码框同时显示 `eye-open` 和 `eye-closed` 两个 SVG
- 视觉上显得冗余

**优化方案**：
- 仅保留 `password-toggle` 按钮内的图标
- 移除 `eye-open` 的显示逻辑，使用单一图标作为切换状态指示

**修改文件**: `Admin_GL/add-account.html`

**修改内容**:
1. 修改 HTML 结构，移除 `eye-open` SVG：
```html
<!-- 优化后 -->
<button type="button" class="password-toggle" onclick="togglePasswordVisibility('addAccountPassword')" aria-label="显示/隐藏密码">
    <span class="password-toggle-icon">
        <!-- 简化为单图标设计 -->
        <svg class="eye-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
            <circle cx="12" cy="12" r="3"></circle>
        </svg>
    </span>
</button>
```

2. 修改 `togglePasswordVisibility` 函数，使用图标颜色变化而非显隐切换：
```javascript
function togglePasswordVisibility(inputId) {
    const input = document.getElementById(inputId);
    const wrapper = input.parentElement;
    const toggleBtn = wrapper.querySelector('.password-toggle');
    const eyeIcon = toggleBtn.querySelector('.eye-icon');

    if (input.type === 'password') {
        input.type = 'text';
        // 通过颜色变化指示状态，而非隐藏SVG
        eyeIcon.style.opacity = '1';
    } else {
        input.type = 'password';
        eyeIcon.style.opacity = '0.6';
    }
}
```

### 3.3 左边页面布局颜色调整

**当前问题**：
- 左侧区域背景色过浅 (`#f8fafc`, `#f1f5f9`)
- 卡片背景与页面背景对比度不足

**优化方案**：
1. 调整 `.add-page-container` 容器背景色
2. 增强卡片与背景的对比
3. 增加视觉层次

**修改文件**: `Admin_GL/css/style.css`

**修改内容**:
```css
/* 优化后的颜色方案 */
.add-page-container {
    max-width: 900px;
    margin: 0 auto;
    padding: 24px;
    background: #e8eef4;  /* 从浅色调整为稍深的色调 */
    min-height: calc(100vh - 48px);
}

.add-card {
    background: #ffffff;
    border-radius: 12px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
    padding: 32px;
    border: 1px solid #c5d3e0;  /* 增强边框颜色 */
}
```

---

## 4. 影响评估

### 4.1 视觉影响
- 返回按钮：更加简洁，与页面整体风格协调
- 密码框：视觉更简洁，功能不受影响
- 页面布局：颜色更深，层次感更强

### 4.2 功能影响
- 返回按钮：功能不变
- 密码框：切换功能保持正常
- 页面布局：不影响任何功能

### 4.3 兼容性
- CSS 变更向后兼容
- 不涉及 JavaScript 逻辑变更

---

## 5. 实施计划

### 步骤 1: 返回按钮样式优化
1. 修改 `add-account.html` 中的 `.back-link` 样式

### 步骤 2: 密码框图标简化
1. 修改 `add-account.html` 中的密码框 HTML 结构
2. 简化 `togglePasswordVisibility` 函数

### 步骤 3: 页面布局颜色调整
1. 修改 `css/style.css` 中相关颜色变量
2. 测试在不同分辨率下的显示效果

---

## 6. 验收标准

1. [ ] 返回按钮样式简洁，与页面风格协调
2. [ ] 密码框图标简化，切换功能正常
3. [ ] 页面布局颜色对比度适中，层次分明
4. [ ] 响应式布局在移动端正常显示

---

## 7. 备注

- 所有修改均遵循 KISS 原则，保持简洁
- 颜色调整基于现有 CSS 变量系统
- 修改后需在主流浏览器中测试兼容性
