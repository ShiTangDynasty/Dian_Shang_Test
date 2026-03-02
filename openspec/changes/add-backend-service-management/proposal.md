# Change: Add backend service management scripts (one-click start/stop)

## Why
Local development目前需要手动输入多条命令来启动或关闭 Node.js 后端服务，步骤繁琐、容易出错，也不方便非技术用户或偶尔开发的同学使用。

## What Changes
- 新增一套 **一键启动/关闭后端服务** 的脚本：
  - PowerShell 脚本：`服务管理.ps1`、`启动服务.ps1`、`关闭服务.ps1`
  - 批处理脚本：`服务管理.bat`、`启动服务.bat`、`关闭服务.bat`
- 提供统一的 **服务管理入口**（服务管理脚本），支持：
  - 启动服务、关闭服务、重启服务、查看状态（含健康检查）
  - 交互式菜单模式 + 命令行参数模式
- 为服务管理新增说明文档：
  - `服务管理说明.md`：详细说明
  - `快速参考.md`：快速上手与常用命令

## Impact
- Affected specs: `backend-service-management`
- Affected code:
  - `All_Data_Connect/服务管理.ps1`
  - `All_Data_Connect/服务管理.bat`
  - `All_Data_Connect/启动服务.ps1`
  - `All_Data_Connect/启动服务.bat`
  - `All_Data_Connect/关闭服务.ps1`
  - `All_Data_Connect/关闭服务.bat`
  - `All_Data_Connect/服务管理说明.md`
  - `All_Data_Connect/快速参考.md`



















