## 1. Implementation
- [ ] 1.1 创建/确认后端服务管理脚本文件结构（PowerShell + 批处理）
- [ ] 1.2 在 PowerShell 启动脚本中实现环境检查（Node.js、npm、依赖、`.env`）
- [ ] 1.3 在 PowerShell 启动脚本中实现端口占用检测与处理（端口 3000）
- [ ] 1.4 在 PowerShell 关闭脚本中实现通过端口与进程名智能查找 Node.js 服务并安全关闭
- [ ] 1.5 在 PowerShell 服务管理脚本中实现交互式菜单和 `start/stop/restart/status` 参数
- [ ] 1.6 在批处理脚本中实现基础的一键启动与关闭能力
- [ ] 1.7 编写服务管理说明文档与快速参考文档

## 2. Testing
- [ ] 2.1 在 PowerShell 中测试 `服务管理.ps1` 的四个操作（start/stop/restart/status）
- [ ] 2.2 测试 `启动服务.ps1` 与 `关闭服务.ps1` 在正常场景下行为正确
- [ ] 2.3 模拟端口被占用场景，验证提示与处理逻辑
- [ ] 2.4 在 CMD 中测试 `服务管理.bat`、`启动服务.bat`、`关闭服务.bat`
- [ ] 2.5 在无 Node.js / 无 `.env` / 无 `node_modules` 等异常场景下，验证错误提示友好

## 3. Documentation & Adoption
- [ ] 3.1 在后端 README 或配置文档中增加指向服务管理说明的链接
- [ ] 3.2 与日常开发流程对齐：推荐使用服务管理脚本替代手动命令



















