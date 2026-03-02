## ADDED Requirements

### Requirement: Backend service can be started and stopped with one-click scripts
The backend API service for 淘淘购物 MUST provide one-click scripts to reliably start and stop the Node.js server in local development.

#### Scenario: Start service from PowerShell main controller
- **WHEN** the developer runs `服务管理.ps1` in PowerShell and chooses `启动服务`（或使用 `start` 参数）
- **THEN** the script MUST:
  - 检查 Node.js 与 npm 是否安装
  - 检查依赖是否安装（如无则自动执行 `npm install`）
  - 检查 `.env` 配置文件是否存在
  - 检查端口 3000 是否被占用并在用户确认后处理
  - 启动后端服务（等效于 `npm start`）

#### Scenario: Start service from batch script
- **WHEN** the developer double-clicks `启动服务.bat` 或在 CMD 中执行该脚本
- **THEN** the script MUST:
  - 在项目根目录（`All_Data_Connect`）下运行
  - 检查 Node.js 与 npm 是否可用
  - 在缺少依赖时执行 `npm install`
  - 调用 `npm start` 启动后端服务

### Requirement: Backend service can be safely stopped with one-click scripts
The backend API service MUST provide scripts to safely stop the Node.js server without手动查找 PID。

#### Scenario: Stop service from PowerShell controller
- **WHEN** the developer runs `服务管理.ps1` 并选择 `关闭服务`（或使用 `stop` 参数）
- **THEN** the script MUST:
  - 检查端口 3000 是否有正在监听的进程
  - 如果找到 Node.js 进程，则优先通过端口关联的 PID 进行关闭
  - 如未找到端口占用，但存在 Node.js 进程时，提示用户是否关闭所有 Node.js 进程
  - 在完成后输出“服务已关闭”或“未找到运行中的服务”的明确结果

#### Scenario: Stop service from batch script
- **WHEN** the developer双击 `关闭服务.bat` 或在 CMD 中执行该脚本
- **THEN** the script MUST:
  - 使用 `netstat` + `taskkill` 查找并关闭监听端口 3000 的进程
  - 如未找到端口占用，但存在 Node.js 进程时，提示用户是否关闭所有 `node.exe` 进程
  - 在完成后打印关闭结果并暂停窗口，方便查看

### Requirement: Service management controller provides status and restart operations
The backend service management layer MUST provide a unified controller to support status inspection and restart flows.

#### Scenario: Check service status
- **WHEN** the developer运行 `服务管理.ps1 status` 或在交互式菜单中选择 “查看状态”
- **THEN** the script MUST:
  - 检查端口 3000 是否有监听中的进程
  - 如服务运行中，显示进程 PID 与进程名
  - 通过调用 `http://localhost:3000/health` 进行健康检查，并展示结果

#### Scenario: Restart service
- **WHEN** the developer uses `服务管理.ps1 restart` 或在菜单中选择 “重启服务”
- **THEN** the script MUST:
  - 先调用关闭逻辑停止当前服务
  - 等待短暂时间（例如 1–3 秒）
  - 再调用启动逻辑重新启动服务



















