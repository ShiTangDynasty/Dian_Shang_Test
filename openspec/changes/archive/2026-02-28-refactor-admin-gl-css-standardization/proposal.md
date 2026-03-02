## Change: 规范化 Admin_GL 前端样式归档到 css 目录

## Why
- 当前 `Admin_GL/` 前端页面中样式来源分散（`css/style.css`、页面内 `<style>`、HTML 内联 `style`、JS 直接写 `element.style.*`），导致样式维护成本高、复用困难。
- 项目约定要求 HTML/CSS/JS 分离，需将可静态表达的样式统一沉淀到 `Admin_GL/css/` 目录，降低后续页面迭代和联调风险。

## What Changes
- 在不改变页面视觉与交互行为的前提下，将 `Admin_GL/*.html` 中可迁移的页面内 `<style>` 与静态内联样式统一抽离到 `Admin_GL/css/` 下的结构化样式文件。
- 统一样式组织策略：保留 `css/style.css` 作为基础样式入口，按页面或模块新增样式文件（例如 `css/pages/*.css`），并在对应页面通过 `<link>` 引入。
- 对 JS 中运行时样式操作进行规范：
  - 保留必须的动态样式（如显隐、动态宽度、状态色）行为；
  - 优先将可替代的样式写法改为 class 切换并由 CSS 承载，减少硬编码 `element.style.*`。
- 建立 Admin_GL 样式规范基线：
  - 新增页面默认禁止新增页面内 `<style>` 与静态内联 `style`；
  - 需要动态样式时优先新增语义化 class。

## Impact
- Affected specs:
  - `admin-frontend-style`
- Affected code:
  - `Admin_GL/*.html`（含页面级 `<style>` 与内联样式）
  - `Admin_GL/css/style.css`
  - `Admin_GL/css/pages/*.css`（新增）
  - `Admin_GL/js/admin.js`
  - `Admin_GL/js/layout/confirm-modal.js`
