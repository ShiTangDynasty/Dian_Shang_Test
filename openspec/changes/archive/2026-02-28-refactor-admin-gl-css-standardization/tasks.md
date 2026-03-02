## 1. 样式盘点与迁移设计
- [x] 1.1 盘点 `Admin_GL/` 下样式来源（`css/style.css`、页面 `<style>`、静态内联 `style`、JS 动态样式）并形成页面级迁移清单。
- [x] 1.2 设计 `Admin_GL/css/` 目录内目标结构与命名规则（保留 `style.css` 基础样式，新增页面或模块样式文件）。
- [x] 1.3 为每个页面定义样式文件映射与 `<link>` 引入顺序，避免重复和覆盖冲突。

## 2. 页面样式抽离到 css 目录
- [x] 2.1 将页面内 `<style>` 样式块迁移到 `Admin_GL/css/` 下对应样式文件。
- [x] 2.2 将可静态表达的内联 `style` 改为语义化 class，并把样式定义迁移到 `Admin_GL/css/`。
- [x] 2.3 更新 `Admin_GL/*.html` 的样式引用，确保页面样式仅通过 `Admin_GL/css/` 中样式文件加载。

## 3. 动态样式规范化
- [x] 3.1 审查 `Admin_GL/js/admin.js` 与 `Admin_GL/js/layout/confirm-modal.js` 中 `element.style.*` 用法，区分“必须动态”与“可类名化”场景。
- [x] 3.2 将“可类名化”的动态样式改为 `classList` 切换，并将样式定义落到 `Admin_GL/css/`。
- [x] 3.3 保留“必须动态”的最小样式赋值（如运行时计算宽度），移除可静态化的重复样式赋值。

## 4. 验证与收尾
- [x] 4.1 对 Admin_GL 关键页面执行视觉回归，确认迁移前后布局、颜色、间距与交互一致。
- [x] 4.2 验证关键交互（登录、弹窗、侧边栏、列表筛选/切换）在样式迁移后可正常工作。
- [x] 4.3 完成提案阶段校验：运行 `openspec validate refactor-admin-gl-css-standardization --strict` 并处理问题。
