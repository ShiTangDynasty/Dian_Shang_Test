## ADDED Requirements

### Requirement: 商户信息下拉选择
管理员界面 SHALL 提供下拉选择功能，用于快速查看和切换不同商户的信息。

#### Scenario: 显示账户信息下拉框
- **WHEN** 管理员进入商户管理页面
- **THEN** 页面顶部 SHALL 显示"账户信息"下拉框
- **AND** 下拉框 SHALL 包含选项：账户ID、用户名、邮箱、账户状态、注册时间

#### Scenario: 显示店铺信息下拉框
- **WHEN** 管理员进入商户管理页面
- **THEN** 页面顶部 SHALL 显示"店铺信息"下拉框
- **AND** 下拉框 SHALL 包含选项：店铺名称、店铺类型、店铺状态、创建时间、商品数量

### Requirement: 下拉框联动功能
商户下拉选择与信息展示 SHALL 实现联动更新。

#### Scenario: 选择商户更新下拉框
- **WHEN** 管理员从商户列表选择某个商户
- **THEN** 账户信息下拉框 SHALL 自动更新为该商户的账户数据
- **AND** 店铺信息下拉框 SHALL 自动更新为该商户的店铺数据

#### Scenario: 下拉框选择触发预览
- **WHEN** 管理员在账户信息或店铺信息下拉框中选择某项
- **THEN** 系统 SHALL 显示对应信息的详细预览
- **AND** 预览内容 SHALL 以卡片形式展示在页面适当位置

### Requirement: 下拉框交互体验
下拉框 SHALL 提供良好的用户交互体验。

#### Scenario: 下拉框搜索功能
- **WHEN** 下拉框选项超过10个
- **THEN** 下拉框 SHALL 支持输入搜索关键词
- **AND** 搜索结果 SHALL 实时过滤显示

#### Scenario: 下拉框加载状态
- **WHEN** 下拉框数据正在加载
- **THEN** 下拉框 SHALL 显示加载指示器
- **AND** 加载完成后 SHALL 自动显示数据选项