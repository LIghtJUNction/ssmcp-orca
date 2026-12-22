# SSMCP for Orca

Native [Orca](https://orca.dev/) plugin for [Secure Sharing MCP (SSMCP)](https://github.com/LIghtJUNction/ssmcp). Bring your explicitly shared devices, files and MCP tools into the agents you launch in Orca.

## Install

Requires Orca **1.4.276 or newer**. In **Settings → Plugins → Add plugin → From a Git URL…**, use `https://github.com/LIghtJUNction/ssmcp-orca.git#v0.1.0`, or search for SSMCP in the community catalog once its listing is available. Approve the declared Streamable HTTP MCP server. In **Settings → MCP servers → From plugins**, find SSMCP, complete its OAuth sign-in, and select the agents/workspaces that should have access. Start a new agent session. The exact sign-in experience depends on the agent and Orca version.

This release contributes the public hosted relay `https://ssmcp.lmm.best/mcp`. The plugin itself needs no Node worker, bundled executable, installation script, API key, or secret. SSMCP's own OAuth login and mount permissions govern access. Publishing your devices is a separate operation: install SSMCP on the devices and follow the [setup guide](https://github.com/LIghtJUNction/ssmcp#set-up-your-first-relay) (or run `ssmcp setup`). Only mount what you intend to share.

## First use

Ask your Orca agent to use the SSMCP `shell` tool with `ls /_hosts`. Choose an actual listed device and enumerate its mounts with `ls /_hosts/<device>`. You can then read an authorized file or invoke a deliberately published MCP resource. A mounted shell may execute commands on that device; use read-only file mounts unless you intend to grant execution. Orca workspace/agent assignments control which agents see the server; the relay continues to enforce the granted permissions, and human-only actions still require the relay's confirmation.

## Self-hosted relay

This plugin has a fixed endpoint because Orca's `contributes.mcpServers` manifest does not expose a configurable URL. For a private/self-hosted deployment, add your own HTTPS `/mcp` address as a separate Streamable HTTP server in **Settings → MCP servers**, sign in to your own relay, and disable the hosted plugin server if you don't need it. No private relay address or credential belongs in this repository.

See [SSMCP documentation](https://github.com/LIghtJUNction/ssmcp/blob/main/docs/getting-started.md) and [Orca's MCP documentation](https://orca.dev/docs/agents/mcp-servers). This is an independent community integration, not an official Orca endorsement.

[简体中文](README.zh-CN.md) · MIT
