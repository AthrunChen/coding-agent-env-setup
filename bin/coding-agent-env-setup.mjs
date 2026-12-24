#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {
  AGENTS,
  DEFAULT_ORIGIN,
  PROFILES,
  diagnoseEnv,
  generateAgentConfig,
  normalizeOrigin,
} from "../src/lib.mjs";

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i];
    if (tok.startsWith("--")) {
      const [k, inlineVal] = tok.slice(2).split("=", 2);
      if (inlineVal !== undefined) {
        flags[k] = inlineVal;
      } else if (i + 1 < argv.length && !argv[i + 1].startsWith("--")) {
        flags[k] = argv[++i];
      } else {
        flags[k] = true;
      }
    } else {
      positional.push(tok);
    }
  }
  return { command: positional[0] || "help", positional, flags };
}

function printHelp() {
  console.log(`coding-agent-env-setup v1.0.0 — Unified Config Generator & Env Doctor for AI Coding Agents

Usage:
  coding-agent-env-setup list
  coding-agent-env-setup generate <agent> [--profile balanced|budget|reasoning] [--origin <url>] [--key-env <VAR>] [--shell]
  coding-agent-env-setup apply <agent> --out <path> [--profile balanced|budget|reasoning] [--origin <url>] [--dry-run]
  coding-agent-env-setup doctor [--probe] [--origin <url>]

Supported agents:
  ${AGENTS.map((a) => a.id).join(", ")}

Examples:
  npx -y github:AthrunChen/coding-agent-env-setup list
  npx -y github:AthrunChen/coding-agent-env-setup generate claude-code --profile balanced
  npx -y github:AthrunChen/coding-agent-env-setup generate codex --profile reasoning
  npx -y github:AthrunChen/coding-agent-env-setup generate claude-code-router --profile budget
  npx -y github:AthrunChen/coding-agent-env-setup doctor --probe

Docs: https://docs.ainestracloud.com/?utm_source=github&utm_medium=oss&utm_campaign=coding-agent-env-setup`);
}

function expandHome(p) {
  if (p.startsWith("~/")) return path.join(os.homedir(), p.slice(2));
  return p;
}

async function probeEndpoint(origin) {
  const clean = normalizeOrigin(origin);
  const targets = [
    ["health", `${clean}/health`],
    ["public_pricing", `${clean}/api/v1/pricing/public`],
  ];
  const results = [];
  for (const [name, url] of targets) {
    const t0 = performance.now();
    try {
      const res = await fetch(url, { headers: { "User-Agent": "coding-agent-env-setup/1.0.0" } });
      results.push({ name, url, status: res.status, ok: res.ok, ms: Math.round(performance.now() - t0) });
    } catch (err) {
      results.push({ name, url, status: null, ok: false, error: err.message });
    }
  }
  return results;
}

async function main() {
  const { command, positional, flags } = parseArgs(process.argv.slice(2));
  if (command === "help" || flags.help || flags.h) {
    printHelp();
    return;
  }

  if (command === "list") {
    console.log("| Agent ID | Tool | Protocol | Default Target |");
    console.log("| --- | --- | --- | --- |");
    for (const a of AGENTS) {
      console.log(`| \`${a.id}\` | ${a.name} | ${a.protocol} | \`${a.defaultPath}\` |`);
    }
    console.log("\nProfiles:", Object.entries(PROFILES).map(([k, v]) => `${k} (${v.label})`).join(" | "));
    return;
  }

  if (command === "generate") {
    const agentId = positional[1];
    if (!agentId) {
      console.error("Error: specify an agent ID. Run `list` to see options.");
      process.exitCode = 1;
      return;
    }
    const cfg = generateAgentConfig(agentId, {
      origin: flags.origin || flags["base-url"] || DEFAULT_ORIGIN,
      profile: flags.profile || "balanced",
      keyEnv: flags["key-env"] || "AINESTRA_API_KEY",
      apiKey: flags["api-key"],
    });
    if (flags.shell) {
      console.log(cfg.shellSnippet);
    } else if (flags.json) {
      console.log(JSON.stringify(cfg, null, 2));
    } else {
      console.log(`# Target: ${cfg.suggestedPath} (${cfg.format})\n`);
      process.stdout.write(cfg.content);
    }
    return;
  }

  if (command === "apply") {
    const agentId = positional[1];
    const outFlag = flags.out;
    if (!agentId || !outFlag) {
      console.error("Error: usage: apply <agent> --out <path> [--dry-run]");
      process.exitCode = 1;
      return;
    }
    const cfg = generateAgentConfig(agentId, {
      origin: flags.origin || flags["base-url"] || DEFAULT_ORIGIN,
      profile: flags.profile || "balanced",
      keyEnv: flags["key-env"] || "AINESTRA_API_KEY",
      apiKey: flags["api-key"],
    });
    const outPath = path.resolve(expandHome(String(outFlag)));
    if (flags["dry-run"]) {
      console.log(`[dry-run] Would write ${cfg.content.length} bytes to ${outPath}:\n`);
      process.stdout.write(cfg.content);
      return;
    }
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    if (fs.existsSync(outPath)) {
      const bakPath = `${outPath}.bak-${Date.now()}`;
      fs.copyFileSync(outPath, bakPath);
      console.log(`Backed up existing file to ${bakPath}`);
    }
    fs.writeFileSync(outPath, cfg.content, "utf8");
    console.log(`Wrote ${agentId} config to ${outPath}`);
    return;
  }

  if (command === "doctor") {
    const report = diagnoseEnv(process.env);
    console.log(`Env Doctor: ${report.ok ? "PASS" : "ISSUES FOUND"}`);
    for (const p of report.passed) console.log(`  [ok] ${p}`);
    for (const iss of report.issues) console.log(`  [${iss.severity}] (${iss.code}) ${iss.message}`);
    if (flags.probe) {
      const origin = flags.origin || flags["base-url"] || DEFAULT_ORIGIN;
      const probes = await probeEndpoint(origin);
      console.log("\nEndpoint Probes:");
      for (const pr of probes) {
        console.log(`  [${pr.ok ? "ok" : "fail"}] ${pr.name} -> ${pr.status ?? pr.error} (${pr.ms ?? "-"} ms)`);
      }
    }
    if (!report.ok) process.exitCode = 1;
    return;
  }

  console.error(`Unknown command: ${command}`);
  printHelp();
  process.exitCode = 1;
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exitCode = 1;
});
