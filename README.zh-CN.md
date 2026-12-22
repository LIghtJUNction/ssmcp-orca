# Orca 原生 SSMCP 插件

将 [SSMCP](https://github.com/LIghtJUNction/ssmcp) 接入 [Orca](https://orca.dev/) 的原生 MCP 管理器。无需编写脚本或运行额外的插件进程。

1. 使用 Orca 1.4.276 或更新版本，在 Settings → Plugins 通过 Git URL `https://github.com/LIghtJUNction/ssmcp-orca.git#v0.1.0` 安装并审核插件所声明的 MCP 服务。
2. 进入 Settings → MCP servers → From plugins，找到 SSMCP，完成 OAuth 登录，选择允许使用的 Agent 和工作区，然后新建 Agent 会话。
3. 设备端使用 `ssmcp setup` 并按需发布挂载。让 Agent 调用 SSMCP 的 `shell` 工具执行 `ls /_hosts`，随后使用真实设备名枚举已授权挂载。

插件使用公开托管中继 `https://ssmcp.lmm.best/mcp`。访问控制仍由 SSMCP 管理；仅发布预期共享的资源。挂载 Bash 等终端意味着设备执行权限，请审慎授权。插件不会获取发布端凭据，也不会修改挂载配置。

自建中继可以在 Orca 的 MCP servers 中添加自己的 HTTPS `/mcp` 地址并单独登录。当前 Orca 插件声明中的 URL 是固定的，故自建中继需以独立服务添加；可禁用不需要的托管服务。

[SSMCP 入门](https://github.com/LIghtJUNction/ssmcp/blob/main/docs/getting-started.zh-CN.md) · [English](README.md)
