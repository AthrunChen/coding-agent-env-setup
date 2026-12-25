export const DEFAULT_ORIGIN = "https://api.ainestracloud.com";

export const PROFILES = {
  balanced: {
    label: "Balanced (2026-12 frontier quality + speed)",
    claudeDefault: "claude-sonnet-5-6",
    claudeFast: "claude-sonnet-5-6",
    openaiDefault: "gpt-6.2-sol",
    openaiThink: "gpt-6.3-astra",
    geminiDefault: "gemini-4-carbon",
    budgetModel: "deepseek-v4.1-flash",
    longContextModel: "kimi-k2.7-code",
  },
  budget: {
    label: "Budget (lowest cost for high-volume coding)",
    claudeDefault: "claude-sonnet-5-6",
    claudeFast: "deepseek-v4.1-flash",
    openaiDefault: "deepseek-v4.1-flash",
    openaiThink: "glm-5.3-flash",
    geminiDefault: "gemini-3.8-flash",
    budgetModel: "glm-5.3-flash",
    longContextModel: "qwen-3.8-max",
  },
  reasoning: {
    label: "Max Reasoning (frontier architecture & hard debugging)",
    claudeDefault: "claude-opus-5-6",
    claudeFast: "claude-sonnet-5-6",
    openaiDefault: "gpt-6.3-astra",
    openaiThink: "gpt-6.3-astra",
    geminiDefault: "gemini-4-carbon",
    budgetModel: "gpt-6.2-sol",
    longContextModel: "kimi-k3",
  },
};

export const AGENTS = [
  {
    id: "claude-code",
    name: "Claude Code",
    protocol: "anthropic-messages",
    defaultPath: "~/.claude/settings.json",
    format: "json",
  },
  {
    id: "codex",
    name: "OpenAI Codex CLI",
    protocol: "openai-responses",
    defaultPath: "~/.codex/config.toml",
    format: "toml",
  },
  {
    id: "opencode",
    name: "OpenCode",
    protocol: "openai-compatible + anthropic",
    defaultPath: "./opencode.json",
    format: "json",
  },
  {
    id: "claude-code-router",
    name: "Claude Code Router (musistudio/claude-code-router)",
    protocol: "multi-protocol router",
    defaultPath: "~/.claude-code-router/config.json",
    format: "json",
  },
  {
    id: "gemini-cli",
    name: "Gemini CLI",
    protocol: "gemini-generate-content",
    defaultPath: "shell (.zshrc / .bashrc)",
    format: "sh",
  },
  {
    id: "cline",
    name: "Cline / Roo Code",
    protocol: "openai-compatible",
    defaultPath: "VS Code extension settings JSON",
    format: "json",
  },
  {
    id: "hyperframes",
    name: "HyperFrames / OpenMotion Agent Workflow",
    protocol: "anthropic + openai-compatible",
    defaultPath: ".env.local",
    format: "sh",
  },
];

export function normalizeOrigin(rawUrl = DEFAULT_ORIGIN) {
  let clean = String(rawUrl || DEFAULT_ORIGIN).trim().replace(/\/+$/, "");
  clean = clean.replace(/\/(v1beta|v1)$/i, "");
  return clean || DEFAULT_ORIGIN;
}

export function generateAgentConfig(agentId, opts = {}) {
  const origin = normalizeOrigin(opts.origin || opts.baseUrl || DEFAULT_ORIGIN);
  const profileName = PROFILES[opts.profile] ? opts.profile : "balanced";
  const profile = PROFILES[profileName];
  const keyPlaceholder = opts.apiKey ? String(opts.apiKey) : "sk-your-api-key-here";
  const keyEnv = String(opts.keyEnv || "AINESTRA_API_KEY");

  switch (agentId) {
    case "claude-code": {
      const obj = {
        env: {
          ANTHROPIC_BASE_URL: origin,
          ANTHROPIC_AUTH_TOKEN: keyPlaceholder,
          ANTHROPIC_MODEL: profile.claudeDefault,
          ANTHROPIC_SMALL_FAST_MODEL: profile.claudeFast,
        },
      };
      return {
        agent: agentId,
        format: "json",
        suggestedPath: "~/.claude/settings.json",
        content: JSON.stringify(obj, null, 2) + "\n",
        shellSnippet: [
          `export ANTHROPIC_BASE_URL="${origin}"`,
          `export ANTHROPIC_AUTH_TOKEN="\${${keyEnv}:-${keyPlaceholder}}"`,
          `export ANTHROPIC_MODEL="${profile.claudeDefault}"`,
        ].join("\n"),
      };
    }

    case "codex": {
      const toml = [
        `model_provider = "ainestra"`,
        `model = "${profile.openaiDefault}"`,
        `model_reasoning_effort = "high"`,
        ``,
        `[model_providers.ainestra]`,
        `name = "Ainestra Cloud"`,
        `base_url = "${origin}/v1"`,
        `env_key = "${keyEnv}"`,
        `wire_api = "responses"`,
        ``,
      ].join("\n");
      return {
        agent: agentId,
        format: "toml",
        suggestedPath: "~/.codex/config.toml",
        content: toml,
        shellSnippet: `export ${keyEnv}="${keyPlaceholder}"`,
      };
    }

    case "opencode": {
      const obj = {
        $schema: "https://opencode.ai/config.json",
        provider: {
          ainestra: {
            npm: "@ai-sdk/openai-compatible",
            name: "Ainestra Cloud",
            options: {
              baseURL: `${origin}/v1`,
              apiKey: `{env:${keyEnv}}`,
            },
            models: {
              [profile.openaiDefault]: { name: profile.openaiDefault },
              [profile.claudeDefault]: { name: profile.claudeDefault },
              [profile.budgetModel]: { name: profile.budgetModel },
              [profile.longContextModel]: { name: profile.longContextModel },
            },
          },
        },
        model: `ainestra/${profile.openaiDefault}`,
      };
      return {
        agent: agentId,
        format: "json",
        suggestedPath: "./opencode.json",
        content: JSON.stringify(obj, null, 2) + "\n",
        shellSnippet: `export ${keyEnv}="${keyPlaceholder}"`,
      };
    }

    case "claude-code-router": {
      const obj = {
        Providers: [
          {
            name: "ainestra",
            api_base_url: `${origin}/v1/chat/completions`,
            api_key: `$${keyEnv}`,
            models: [
              profile.claudeDefault,
              profile.openaiDefault,
              profile.openaiThink,
              profile.budgetModel,
              profile.longContextModel,
            ],
          },
        ],
        Router: {
          default: `ainestra,${profile.claudeDefault}`,
          background: `ainestra,${profile.budgetModel}`,
          think: `ainestra,${profile.openaiThink}`,
          longContext: `ainestra,${profile.longContextModel}`,
        },
      };
      return {
        agent: agentId,
        format: "json",
        suggestedPath: "~/.claude-code-router/config.json",
        content: JSON.stringify(obj, null, 2) + "\n",
        shellSnippet: `export ${keyEnv}="${keyPlaceholder}"`,
      };
    }

    case "gemini-cli": {
      const sh = [
        `# Gemini CLI unified endpoint setup`,
        `export GEMINI_API_BASE_URL="${origin}"`,
        `export GEMINI_API_KEY="\${${keyEnv}:-${keyPlaceholder}}"`,
        `export GEMINI_MODEL="${profile.geminiDefault}"`,
        ``,
      ].join("\n");
      return {
        agent: agentId,
        format: "sh",
        suggestedPath: "~/.zshrc",
        content: sh,
        shellSnippet: sh.trim(),
      };
    }

    case "cline": {
      const obj = {
        apiProvider: "openai",
        openAiBaseUrl: `${origin}/v1`,
        openAiApiKey: keyPlaceholder,
        openAiModelId: profile.openaiDefault,
      };
      return {
        agent: agentId,
        format: "json",
        suggestedPath: "Cline Provider Settings",
        content: JSON.stringify(obj, null, 2) + "\n",
        shellSnippet: `export OPENAI_BASE_URL="${origin}/v1"\nexport OPENAI_API_KEY="\${${keyEnv}:-${keyPlaceholder}}"`,
      };
    }

    case "hyperframes": {
      const envFile = [
        `# Agent-driven video editing workflow (HyperFrames / OpenMotion + Claude Code / Codex)`,
        `ANTHROPIC_BASE_URL=${origin}`,
        `ANTHROPIC_AUTH_TOKEN=${keyPlaceholder}`,
        `ANTHROPIC_MODEL=${profile.claudeDefault}`,
        `OPENAI_BASE_URL=${origin}/v1`,
        `OPENAI_API_KEY=${keyPlaceholder}`,
        `OPENAI_MODEL=${profile.openaiDefault}`,
        ``,
      ].join("\n");
      return {
        agent: agentId,
        format: "sh",
        suggestedPath: ".env.local",
        content: envFile,
        shellSnippet: envFile.trim(),
      };
    }

    default:
      throw new Error(`Unsupported agent "${agentId}". Run "list" to inspect supported agents.`);
  }
}

/**
 * Diagnose common environment variable misconfigurations across coding agents.
 */
export function diagnoseEnv(env = process.env) {
  const issues = [];
  const passed = [];

  const anthUrl = (env.ANTHROPIC_BASE_URL || "").trim();
  const anthToken = (env.ANTHROPIC_AUTH_TOKEN || "").trim();
  const anthKey = (env.ANTHROPIC_API_KEY || "").trim();
  const oaiUrl = (env.OPENAI_BASE_URL || "").trim();
  const oaiKey = (env.OPENAI_API_KEY || "").trim();

  if (anthUrl) {
    if (/\/v1\/?$/i.test(anthUrl)) {
      issues.push({
        severity: "error",
        code: "ANTHROPIC_TRAILING_V1",
        message: `ANTHROPIC_BASE_URL ends with "/v1" (${anthUrl}). Claude Code appends "/v1/messages" automatically — strip "/v1" to avoid 404 "/v1/v1/messages".`,
      });
    } else if (!/^https?:\/\//i.test(anthUrl)) {
      issues.push({
        severity: "error",
        code: "ANTHROPIC_INVALID_SCHEME",
        message: `ANTHROPIC_BASE_URL is missing https:// scheme (${anthUrl}).`,
      });
    } else {
      passed.push(`ANTHROPIC_BASE_URL looks well-formed (${anthUrl})`);
    }
  }

  if (anthToken && anthKey) {
    issues.push({
      severity: "warn",
      code: "ANTHROPIC_DUAL_AUTH",
      message: "Both ANTHROPIC_AUTH_TOKEN and ANTHROPIC_API_KEY are set; Claude Code may warn about auth conflict. Prefer ANTHROPIC_AUTH_TOKEN for third-party gateways.",
    });
  } else if (anthUrl && !anthToken && !anthKey) {
    issues.push({
      severity: "warn",
      code: "ANTHROPIC_MISSING_KEY",
      message: "ANTHROPIC_BASE_URL is set without ANTHROPIC_AUTH_TOKEN or ANTHROPIC_API_KEY.",
    });
  }

  if (oaiUrl) {
    if (!/\/v1\/?$/i.test(oaiUrl)) {
      issues.push({
        severity: "warn",
        code: "OPENAI_MISSING_V1",
        message: `OPENAI_BASE_URL (${oaiUrl}) does not end with "/v1". Most OpenAI-compatible SDKs and CLIs expect "<origin>/v1".`,
      });
    } else {
      passed.push(`OPENAI_BASE_URL includes /v1 suffix (${oaiUrl})`);
    }
    if (!oaiKey) {
      issues.push({
        severity: "warn",
        code: "OPENAI_MISSING_KEY",
        message: "OPENAI_BASE_URL is set without OPENAI_API_KEY.",
      });
    }
  }

  for (const [k, v] of [
    ["ANTHROPIC_AUTH_TOKEN", anthToken],
    ["ANTHROPIC_API_KEY", anthKey],
    ["OPENAI_API_KEY", oaiKey],
    ["AINESTRA_API_KEY", (env.AINESTRA_API_KEY || "").trim()],
  ]) {
    if (v && (/\s/.test(v) || /^["']|["']$/.test(v))) {
      issues.push({
        severity: "error",
        code: "KEY_CONTAINS_QUOTES_OR_SPACES",
        message: `${k} contains leading/trailing quotes or whitespace, which causes 401 authentication errors.`,
      });
    }
  }

  if (!anthUrl && !oaiUrl && !env.GEMINI_API_BASE_URL) {
    passed.push("No custom gateway env overrides currently active in this shell.");
  }

  return {
    ok: issues.filter((i) => i.severity === "error").length === 0,
    issues,
    passed,
  };
}
