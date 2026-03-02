# Admin UI Interaction

## MODIFIED Requirements

### Requirement: 用户管理操作界面
管理员后台的用户管理操作 SHALL 使用独立页面进行新增和编辑，而不是弹窗模式。

#### Scenario: 新增用户操作
- **WHEN** 管理员在用户列表页面点击"添加用户"按钮
- **THEN** 跳转到 `add-user.html` 页面
- **AND** 页面显示用户添加表单（用户名、邮箱、手机号、密码、状态）
- **AND** 页面顶部有返回按钮，点击后返回 `users.html`
- **WHEN** 管理员填写表单并点击"保存"
- **THEN** 验证表单必填项
- **WHEN** 验证通过且保存成功
- **THEN** 显示成功 toast 通知
- **AND** 自动跳转回 `users.html` 页面
- **WHEN** 保存失败
- **THEN** 显示错误 toast 通知，停留在当前页面

#### Scenario: 编辑用户操作
- **WHEN** 管理员在用户列表页面点击某个用户的"编辑"按钮
- **THEN** 跳转到 `edit-user.html?id={userId}` 页面
- **AND** 页面显示用户编辑表单，并自动加载该用户的数据
- **AND** 页面顶部有返回按钮，点击后返回 `users.html`
- **WHEN** 管理员修改表单并点击"保存"
- **THEN** 验证表单必填项
- **WHEN** 验证通过且更新成功
- **THEN** 显示成功 toast 通知
- **AND** 自动跳转回 `users.html` 页面
- **WHEN** 更新失败
- **THEN** 显示错误 toast 通知，停留在当前页面
- **WHEN** 用户 ID 不存在或无效
- **THEN** 显示错误 toast 通知，并自动跳转回 `users.html`

#### Scenario: 返回操作
- **WHEN** 管理员在新增或编辑用户页面点击返回按钮
- **THEN** 返回 `users.html` 页面
- **AND** 不保存任何未提交的表单数据

## REMOVED Requirements

### Requirement: 用户管理弹窗操作
管理员后台的用户管理操作不再使用弹窗模式进行新增和编辑。

















