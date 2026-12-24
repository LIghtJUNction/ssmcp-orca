# Orca 原生 SSMCP 插件

将 [SSMCP](https://github.com/LIghtJUNction/ssmcp) 接入 [Orca](https://orca.dev/)，内置官方 Logo 与封面、多中继可配置列表、右侧边栏中继切换面板、状态栏快捷切换以及实时延迟健康检查。

## 功能特性

- **开箱多中继 MCP 注册**：在 **设置 → MCP 服务器 → 来自插件** 中直接提供 `ssmcp`（`https://ssmcp.lmm.best/mcp`）与 `ssmcp-api`（`https://api.lmm.best/mcp`）两个内置中继。
- **可配置多中继列表与侧边栏面板**：在右侧边栏打开 **SSMCP Relays** 面板，支持一键切换当前中继、批量检测延迟与可达性、添加/删除自建 `ssmcpd` 或 Cloudflare Worker 中继，并一键打开对应中继的 Web 控制台。
- **状态栏与命令面板快捷切换**：右下角状态栏实时展示当前激活中继与延迟，点击即可轮切到下一个中继；命令面板支持 `SSMCP: Switch to Next Relay` 与 `SSMCP: Check Active Relay Health`。
- **插件设置同步**：可在侧边栏面板或 **设置 → 插件 → SSMCP** 中编辑 `activeRelayId` 与多行 JSON `relays` 列表。
- **零中继文件存储**：文件始终保留在你的本地设备上，中继只负责发现、授权与传输。

## 安装与使用

1. 需要 Orca `1.4.276` 或更高版本。
2. 在 Orca Community Plugins 中搜索并安装 **SSMCP**（`lightjunction.ssmcp`），或通过 Git URL 安装：
   `https://github.com/LIghtJUNction/ssmcp-orca.git#v0.2.0`
3. 进入 **设置 → MCP 服务器 → 来自插件**，对需要使用的中继完成 OAuth 登录并分配给对应 Agent。
4. 打开右侧边栏 **SSMCP Relays** 面板，即可切换中继、检测健康状态或添加自建中继。

[SSMCP 入门文档](https://github.com/LIghtJUNction/ssmcp/blob/main/docs/getting-started.zh-CN.md) · [English](README.md)
