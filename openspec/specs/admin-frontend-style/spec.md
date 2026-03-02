# admin-frontend-style Specification

## Purpose
规范 Admin_GL 前端样式管理方式：将可静态表达样式集中到 `Admin_GL/css/`，并要求脚本优先通过语义化 class 切换控制状态，仅在运行时计算值场景使用最小必要的动态样式赋值。
## Requirements
### Requirement: Admin_GL 页面样式集中管理到 css 目录
`Admin_GL/*.html` 页面中所有可静态表达的样式 MUST 定义在 `Admin_GL/css/` 目录下的样式文件中，而不是页面内 `<style>` 或静态内联 `style`。

#### Scenario: 页面样式通过 css 文件加载
- **WHEN** 任一 `Admin_GL/*.html` 页面被访问
- **THEN** 页面 SHALL 通过 `<link rel="stylesheet">` 从 `Admin_GL/css/` 加载所需样式。

#### Scenario: 页面内静态样式被抽离
- **WHEN** 页面存在可静态表达的 `<style>` 块或内联 `style`
- **THEN** 这些样式 MUST 被迁移到 `Admin_GL/css/` 下对应样式文件，并在 HTML 中改为 class 引用。

### Requirement: 动态样式优先使用 class 切换
Admin_GL 前端脚本在处理 UI 状态变化时 MUST 优先通过 `classList` 切换语义化 class 来驱动样式；仅当样式值依赖运行时计算且无法预定义时，才允许最小必要的 `element.style.*` 赋值。

#### Scenario: 可预定义状态使用 class 控制
- **WHEN** 脚本需要切换显隐、激活态、错误态等可预定义视觉状态
- **THEN** 脚本 SHALL 切换 class，且对应样式 SHALL 定义在 `Admin_GL/css/` 中。

#### Scenario: 运行时计算值允许最小内联赋值
- **WHEN** 脚本需要写入运行时计算值（例如动态宽度）
- **THEN** 脚本 SHALL 仅赋值该计算属性，并 SHALL NOT 同时写入可静态化的样式声明。

