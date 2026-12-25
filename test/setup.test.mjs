import test from "node:test";
import assert from "node:assert/strict";
import {
  AGENTS,
  diagnoseEnv,
  generateAgentConfig,
  normalizeOrigin,
} from "../src/lib.mjs";

test("normalizeOrigin strips trailing /v1 and /v1beta suffixes", () => {
  assert.equal(normalizeOrigin("https://api.ainestracloud.com/v1/"), "https://api.ainestracloud.com");
  assert.equal(normalizeOrigin("https://api.ainestracloud.com/v1beta"), "https://api.ainestracloud.com");
  assert.equal(normalizeOrigin("https://example.com/"), "https://example.com");
});

test("claude-code config never appends /v1 to ANTHROPIC_BASE_URL", () => {
  const cfg = generateAgentConfig("claude-code", { baseUrl: "https://api.ainestracloud.com/v1" });
  const parsed = JSON.parse(cfg.content);
  assert.equal(parsed.env.ANTHROPIC_BASE_URL, "https://api.ainestracloud.com");
  assert.equal(parsed.env.ANTHROPIC_MODEL, "claude-sonnet-5-6");
});

test("codex config outputs valid Responses TOML with /v1 base_url", () => {
  const cfg = generateAgentConfig("codex", { profile: "reasoning" });
  assert.equal(cfg.format, "toml");
  assert.match(cfg.content, /base_url = "https:\/\/api\.ainestracloud\.com\/v1"/);
  assert.match(cfg.content, /wire_api = "responses"/);
  assert.match(cfg.content, /model = "gpt-6\.3-astra"/);
});

test("claude-code-router generates multi-tier JSON matching router schema", () => {
  const cfg = generateAgentConfig("claude-code-router", { profile: "budget" });
  const parsed = JSON.parse(cfg.content);
  assert.equal(parsed.Providers[0].name, "ainestra");
  assert.equal(parsed.Providers[0].api_base_url, "https://api.ainestracloud.com/v1/chat/completions");
  assert.ok(parsed.Router.default.startsWith("ainestra,"));
  assert.ok(parsed.Router.think.startsWith("ainestra,"));
  assert.ok(parsed.Router.longContext.startsWith("ainestra,"));
});

test("opencode, gemini-cli, cline, and hyperframes generate valid outputs", () => {
  for (const a of AGENTS) {
    const cfg = generateAgentConfig(a.id);
    assert.ok(cfg.content.length > 20, `Empty config for ${a.id}`);
    if (cfg.format === "json") {
      assert.doesNotThrow(() => JSON.parse(cfg.content), `Invalid JSON for ${a.id}`);
    }
  }
});

test("diagnoseEnv catches trailing /v1 on ANTHROPIC_BASE_URL", () => {
  const res = diagnoseEnv({
    ANTHROPIC_BASE_URL: "https://api.ainestracloud.com/v1",
    ANTHROPIC_AUTH_TOKEN: "sk-example-token",
  });
  assert.equal(res.ok, false);
  assert.ok(res.issues.some((i) => i.code === "ANTHROPIC_TRAILING_V1"));
});

test("diagnoseEnv warns on dual Anthropic auth vars and missing /v1 on OPENAI_BASE_URL", () => {
  const res = diagnoseEnv({
    ANTHROPIC_BASE_URL: "https://api.ainestracloud.com",
    ANTHROPIC_AUTH_TOKEN: "sk-example-1",
    ANTHROPIC_API_KEY: "sk-example-2",
    OPENAI_BASE_URL: "https://api.ainestracloud.com",
  });
  assert.equal(res.ok, true);
  assert.ok(res.issues.some((i) => i.code === "ANTHROPIC_DUAL_AUTH"));
  assert.ok(res.issues.some((i) => i.code === "OPENAI_MISSING_V1"));
});

test("diagnoseEnv catches accidental quotes/spaces in API keys", () => {
  const res = diagnoseEnv({
    OPENAI_BASE_URL: "https://api.ainestracloud.com/v1",
    OPENAI_API_KEY: '"sk-example-quoted"',
  });
  assert.equal(res.ok, false);
  assert.ok(res.issues.some((i) => i.code === "KEY_CONTAINS_QUOTES_OR_SPACES"));
});
