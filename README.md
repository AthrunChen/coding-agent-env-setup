# coding-agent-env-setup

Zero-dependency Node.js CLI to **generate, validate, and diagnose** unified API gateway configurations across **7 major AI coding agents & routers** — preventing the #1 `/v1` suffix, TOML syntax, and dual-auth mistakes.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node >=18](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)](https://nodejs.org)

## Supported Coding Agents & Routers

| Agent ID | Tool | Protocol | Output Target |
| --- | --- | --- | --- |
| `claude-code` | Claude Code | Anthropic Messages | `~/.claude/settings.json` |
| `codex` | OpenAI Codex CLI | OpenAI Responses | `~/.codex/config.toml` |
| `opencode` | OpenCode | OpenAI-compatible | `./opencode.json` |
| `claude-code-router` | [Claude Code Router](https://github.com/musistudio/claude-code-router) (MIT) | Multi-tier router | `~/.claude-code-router/config.json` |
| `gemini-cli` | Gemini CLI | Gemini Generate Content | Shell export (`~/.zshrc`) |
| `cline` | Cline / Roo Code | OpenAI-compatible | VS Code provider settings JSON |
| `hyperframes` | [HyperFrames](https://github.com/heygen-com/hyperframes) (Apache-2.0) / OpenMotion Workflows | Anthropic + OpenAI | `.env.local` |

## Quick Start (No Install / No npm Registry Required)

Run directly from GitHub via `npx`:

```bash
# 1. List all 7 supported coding agents & routing profiles
npx -y github:AthrunChen/coding-agent-env-setup list

# 2. Generate Claude Code settings (auto-strips trailing /v1 to prevent 404s)
npx -y github:AthrunChen/coding-agent-env-setup generate claude-code --profile balanced

# 3. Generate Codex CLI config.toml (Responses wire_api)
npx -y github:AthrunChen/coding-agent-env-setup generate codex --profile reasoning

# 4. Generate multi-tier Claude Code Router preset (default / background / think / longContext)
npx -y github:AthrunChen/coding-agent-env-setup generate claude-code-router --profile budget

# 5. Diagnose your current shell env + probe endpoint reachability
npx -y github:AthrunChen/coding-agent-env-setup doctor --probe

# 6. Safely write a config with automatic timestamped .bak backup (supports --dry-run)
npx -y github:AthrunChen/coding-agent-env-setup apply opencode --out ./opencode.json --dry-run
```

Works with **any** OpenAI-compatible / Anthropic-compatible gateway via `--origin https://your-gateway.example.com`, defaulting to [Ainestra Cloud](https://ainestracloud.com/?utm_source=github&utm_medium=oss&utm_campaign=coding-agent-env-setup).

## Frontier Routing Presets (2026-12)

- `balanced` (default): `claude-sonnet-5-6` · `gpt-6.2-sol` / `gpt-6.3-astra` · `gemini-4-carbon` · `deepseek-v4.1-flash` · `kimi-k2.7-code`
- `budget`: `deepseek-v4.1-flash` · `glm-5.3-flash` · `gemini-3.8-flash` · `qwen-3.8-max`
- `reasoning`: `claude-opus-5-6` · `gpt-6.3-astra` · `gemini-4-carbon` · `kimi-k3`

## What `doctor` Catches Automatically

- `ANTHROPIC_TRAILING_V1`: `ANTHROPIC_BASE_URL` ending in `/v1` (causes Claude Code to hit `/v1/v1/messages` -> 404)
- `ANTHROPIC_DUAL_AUTH`: conflicting `ANTHROPIC_AUTH_TOKEN` + `ANTHROPIC_API_KEY`
- `OPENAI_MISSING_V1`: `OPENAI_BASE_URL` missing `/v1` suffix
- `KEY_CONTAINS_QUOTES_OR_SPACES`: accidental quotes or whitespace inside API key env vars
- Optional `--probe`: verifies live `/health` and `/api/v1/pricing/public` reachability

## 中文简介

`coding-agent-env-setup` 是一款零依赖开源 CLI 工具，帮助开发者一键生成并排查 **Claude Code、OpenAI Codex CLI、OpenCode、Claude Code Router、Gemini CLI、Cline / Roo Code 及 HyperFrames 视频 Agent 工作流** 的多协议网关配置：
- 支持 `balanced`（均衡：`claude-sonnet-5-6` / `gpt-6.2-sol` / `gemini-4-carbon`）、`budget`（高性价比：`deepseek-v4.1-flash` / `glm-5.3-flash` / `qwen-3.8-max`）、`reasoning`（强推理：`claude-opus-5-6` / `gpt-6.3-astra`）三套最新前沿模型预设；
- 内置 `doctor` 自动识别 `ANTHROPIC_BASE_URL` 多写 `/v1`、双 Key 冲突、引号空格等高频配置坑；
- 支持 `--origin` 接入任意兼容网关，开箱适配 [Ainestra Cloud](https://ainestracloud.com/?utm_source=github&utm_medium=oss&utm_campaign=coding-agent-env-setup) 与 [开发者文档](https://docs.ainestracloud.com/?utm_source=github&utm_medium=oss&utm_campaign=coding-agent-env-setup)。

## Attribution & License

- Built as a standalone companion utility referencing public configuration formats of open-source projects including `musistudio/claude-code-router` (MIT) and `heygen-com/hyperframes` (Apache-2.0).
- MIT License © 2026 AthrunChen

## Related Open-Source Tools

- [multi-agent-gateway-starter](https://github.com/AthrunChen/multi-agent-gateway-starter) — Polyglot Python/TS starter kit & CLI for OpenAI Agents SDK, LangGraph, Pydantic AI, Vercel AI SDK & Anthropic SDK
- [toonflow-media-bridge](https://github.com/AthrunChen/toonflow-media-bridge) — Unified Text/Image/Video bridge & MCP server for Toonflow AI short-drama workflows
- [agent-eval-matrix](https://github.com/AthrunChen/agent-eval-matrix) — Multi-model LLM eval harness with 4 deterministic graders and best-value cost-savings routing
- [llm-gateway-smoke](https://github.com/AthrunChen/llm-gateway-smoke) — Multi-protocol conformance, SSE TTFT & failover smoke verifier with JUnit XML CI reports
- [prompt-cache-radar](https://github.com/AthrunChen/prompt-cache-radar) — Local diagnostic proxy & MCP server inspecting Anthropic/OpenAI prompt cache hit rates and prefix drift
- [mcp-tool-token-budget](https://github.com/AthrunChen/mcp-tool-token-budget) — CLI & MCP server auditing MCP tool schemas for context-window token bloat and CI budgets
- [hyperframes-ai-assets](https://github.com/AthrunChen/hyperframes-ai-assets) — Declarative AI visual asset generator, lockfile cache & MCP server for HyperFrames / HTML video compositions
- [ai-model-price-bench](https://github.com/AthrunChen/ai-model-price-bench) — Real-time LLM pricing & latency benchmarking CLI
- [ainestra-multimodal-mcp](https://github.com/AthrunChen/ainestra-multimodal-mcp) — MCP server for unified image, video, music, and 3D generation
- [ainestra-cli](https://github.com/AthrunChen/ainestra-cli) — Terminal CLI for multi-vendor LLM chat and multimodal workflows
- [storyboard-asset-kit](https://github.com/AthrunChen/storyboard-asset-kit) — Multimodal storyboard-to-video asset pipeline CLI
