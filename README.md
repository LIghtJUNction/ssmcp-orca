# SSMCP for Orca

Native [Orca](https://orca.dev/) plugin for [SSMCP](https://github.com/LIghtJUNction/ssmcp) with official branding, configurable multi-relay support, a right-sidebar relay switcher panel, status bar indicator, and live endpoint health checks.

## Features

- **Preconfigured Multi-Relay MCP Servers**: Registers both `ssmcp` (`https://ssmcp.lmm.best/mcp`) and `ssmcp-api` (`https://api.lmm.best/mcp`) directly in **Settings → MCP servers → From plugins**.
- **Configurable Relay List & Switcher Panel**: Open the **SSMCP Relays** sidebar panel to switch between built-in and custom self-hosted relays, check HTTP reachability & latency, add/remove custom relays, and jump straight to each relay's web console.
- **One-Click Status Bar Cycling**: Shows the active relay and latency in the status bar; click to cycle to the next relay or run **SSMCP: Switch to Next Relay** from the command palette.
- **Persistent Plugin Settings**: Manage `activeRelayId` and the `relays` JSON array either visually in the sidebar panel or in **Settings → Plugins → SSMCP**.
- **Zero Relay File Storage**: Files stay on your devices; relays handle discovery, authorization, and transfer only.

## Installation

1. Requires Orca `>=1.4.276`.
2. Install **SSMCP** (`lightjunction.ssmcp`) from Orca Community Plugins, or install directly via Git URL:
   `https://github.com/LIghtJUNction/ssmcp-orca.git#v0.2.0`
3. Open **Settings → MCP servers → From plugins**, sign in via OAuth for the relay(s) you want to use, and enable them for your agents.
4. Open the **SSMCP Relays** panel in the right sidebar to switch relays, run health checks, or register your own self-hosted `ssmcpd` / Cloudflare Worker relay.

[SSMCP Getting Started](https://github.com/LIghtJUNction/ssmcp/blob/main/docs/getting-started.md) · [中文说明](README.zh-CN.md)
