# OpenSpec 工作流程指南

## 概述

OpenSpec 是一个规范驱动的开发工作流，帮助你管理功能变更和项目规范。它通过三个阶段来组织工作：**创建变更提案** → **实施变更** → **归档变更**。

## 三个阶段

### 阶段 1: 创建变更提案 (Creating Changes)

**何时创建提案？**
- ✅ 添加新功能或能力
- ✅ 进行破坏性变更（API、数据结构）
- ✅ 改变架构或设计模式
- ✅ 性能优化（改变行为）
- ✅ 更新安全模式

**何时跳过提案？**
- ❌ Bug修复（恢复预期行为）
- ❌ 拼写错误、格式调整、注释
- ❌ 依赖更新（非破坏性）
- ❌ 配置变更
- ❌ 为现有行为添加测试

**创建提案的步骤：**

1. **选择唯一的变更ID**
   - 使用 kebab-case（如 `add-user-profile`）
   - 使用动词开头（`add-`, `update-`, `remove-`, `refactor-`）
   - 确保唯一性

2. **创建目录结构**
   ```
   openspec/changes/add-user-profile/
   ├── proposal.md      # 为什么、改什么、影响
   ├── tasks.md         # 实施清单
   ├── design.md        # 技术决策（可选）
   └── specs/           # 规范变更
       └── [capability]/
           └── spec.md  # ADDED/MODIFIED/REMOVED
   ```

3. **编写 proposal.md**
   ```markdown
   # Change: [简短描述]
   
   ## Why
   [1-2句话说明问题/机会]
   
   ## What Changes
   - [变更列表]
   - [标记破坏性变更为 **BREAKING**]
   
   ## Impact
   - Affected specs: [能力列表]
   - Affected code: [关键文件/系统]
   ```

4. **编写规范变更 (spec.md)**
   ```markdown
   ## ADDED Requirements
   ### Requirement: 新功能名称
   系统 SHALL 提供...
   
   #### Scenario: 成功场景
   - **WHEN** 用户执行操作
   - **THEN** 预期结果
   
   ## MODIFIED Requirements
   ### Requirement: 现有功能
   [完整的修改后需求]
   
   ## REMOVED Requirements
   ### Requirement: 旧功能
   **Reason**: [为什么移除]
   **Migration**: [如何处理]
   ```

5. **创建 tasks.md**
   ```markdown
   ## 1. 实施
   - [ ] 1.1 创建数据库架构
   - [ ] 1.2 实现API端点
   - [ ] 1.3 添加前端组件
   - [ ] 1.4 编写测试
   ```

6. **验证提案**
   ```bash
   openspec validate add-user-profile --strict
   ```

### 阶段 2: 实施变更 (Implementing Changes)

**实施步骤：**

1. **阅读提案文档**
   - 阅读 `proposal.md` 了解要构建什么
   - 阅读 `design.md`（如果存在）了解技术决策
   - 阅读 `tasks.md` 获取实施清单

2. **按顺序实施任务**
   - 按照 `tasks.md` 中的顺序完成
   - 每完成一个任务，标记为 `- [x]`

3. **确认完成**
   - 确保 `tasks.md` 中所有项目都完成
   - 更新所有任务状态为 `- [x]`

4. **重要：等待批准**
   - ⚠️ **不要**在提案被审查和批准之前开始实施

### 阶段 3: 归档变更 (Archiving Changes)

**部署后归档：**

1. **移动变更目录**
   ```
   changes/add-user-profile/ → changes/archive/2024-01-15-add-user-profile/
   ```

2. **更新规范**
   - 如果能力发生变化，更新 `specs/` 目录

3. **使用工具归档**
   ```bash
   openspec archive add-user-profile --yes
   ```

4. **验证归档**
   ```bash
   openspec validate --strict
   ```

## 关键概念

### 规范 (Specs)

- **位置**: `openspec/specs/[capability]/spec.md`
- **作用**: 描述当前已构建的功能（真相）
- **格式**: 需求 (Requirements) + 场景 (Scenarios)

### 变更 (Changes)

- **位置**: `openspec/changes/[change-id]/`
- **作用**: 描述应该改变什么（提案）
- **状态**:
  - `changes/` - 提案中，尚未构建
  - `specs/` - 已构建并部署
  - `archive/` - 已完成变更

### 能力 (Capabilities)

- **命名**: 使用动词-名词（如 `user-auth`, `payment-capture`）
- **原则**: 每个能力单一目的
- **规则**: 10分钟可理解性规则

## 常用命令

```bash
# 列出活动变更
openspec list

# 列出规范
openspec list --specs

# 显示变更或规范详情
openspec show [item]

# 验证变更或规范
openspec validate [item] --strict

# 归档变更
openspec archive <change-id> --yes
```

## 规范文件格式

### 场景格式（重要！）

**正确格式**（使用 `####` 标题）：
```markdown
#### Scenario: 用户登录成功
- **WHEN** 提供有效凭据
- **THEN** 返回JWT令牌
```

**错误格式**：
```markdown
- **Scenario: 用户登录**  ❌
**Scenario**: 用户登录     ❌
### Scenario: 用户登录      ❌
```

### 需求措辞

- 使用 `SHALL`/`MUST` 表示规范性需求
- 避免使用 `should`/`may`（除非有意非规范性）

### 变更操作

- `## ADDED Requirements` - 新能力
- `## MODIFIED Requirements` - 改变行为
- `## REMOVED Requirements` - 废弃功能
- `## RENAMED Requirements` - 名称变更

## 最佳实践

### 简单优先

- 默认 <100 行新代码
- 单文件实现直到证明不足
- 避免没有明确理由的框架
- 选择经过验证的模式

### 复杂性触发器

仅在以下情况添加复杂性：
- 性能数据显示当前解决方案太慢
- 具体的规模要求（>1000用户，>100MB数据）
- 多个已证明的用例需要抽象

### 清晰引用

- 使用 `file.ts:42` 格式表示代码位置
- 将规范引用为 `specs/auth/spec.md`
- 链接相关变更和PR

## 工作流程示例

### 示例：添加用户个人信息功能

1. **创建变更提案**
   ```bash
   mkdir -p openspec/changes/add-user-profile/specs/user-frontend
   ```

2. **编写 proposal.md**
   ```markdown
   # Change: 添加用户个人信息页面
   
   ## Why
   用户需要查看和管理个人信息，提升用户体验。
   
   ## What Changes
   - 新增个人信息页面 (profile.html)
   - 首页添加个人信息入口
   - 显示用户基本信息（用户名、邮箱、注册时间）
   
   ## Impact
   - Affected specs: user-frontend
   - Affected code: User_Date/profile.html, User_Date/index.html, User_Date/js/auth.js
   ```

3. **编写规范变更**
   ```markdown
   ## ADDED Requirements
   ### Requirement: 用户个人信息页面
   系统 SHALL 提供用户个人信息查看和管理页面。
   
   #### Scenario: 访问个人信息页面
   - **WHEN** 用户点击首页的个人信息入口
   - **THEN** 跳转到个人信息页面
   
   #### Scenario: 显示用户信息
   - **WHEN** 用户访问个人信息页面
   - **THEN** 显示用户名、邮箱、注册时间等信息
   ```

4. **创建任务清单**
   ```markdown
   ## 1. 页面创建
   - [ ] 1.1 创建 profile.html
   - [ ] 1.2 添加用户信息展示区域
   
   ## 2. 功能实现
   - [ ] 2.1 实现用户信息加载
   - [ ] 2.2 添加首页个人信息入口
   ```

5. **验证**
   ```bash
   openspec validate add-user-profile --strict
   ```

6. **等待批准后实施**

7. **完成后归档**
   ```bash
   openspec archive add-user-profile --yes
   ```

## 常见问题

### Q: 什么时候需要 design.md？

A: 当满足以下任一条件时：
- 跨模块变更（多个服务/模块）
- 新的架构模式
- 新的外部依赖或重要的数据模型变更
- 安全、性能或迁移复杂性
- 需要技术决策的模糊性

### Q: ADDED vs MODIFIED 的区别？

A:
- **ADDED**: 引入新的独立能力
- **MODIFIED**: 改变现有需求的行为、范围或接受标准（必须包含完整更新后的需求）

### Q: 如何避免规范冲突？

A:
1. 运行 `openspec list` 查看活动变更
2. 检查重叠的规范
3. 与变更所有者协调
4. 考虑合并提案

## 总结

OpenSpec 的核心思想：
- **规范是真相** - `specs/` 描述已构建的内容
- **变更是提案** - `changes/` 描述应该改变的内容
- **保持同步** - 归档后将变更合并到规范中

记住：在开始实施之前，始终先创建提案并获得批准！





















