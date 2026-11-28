import { resolveTaskcoreRunnerPiThinkingLevel } from "./taskcore-runner-permissions.js";
import { describe, expect, it } from "vitest";

import {
  TASKCORE_RUNNER_DEFAULT_MODELS,
  TASKCORE_RUNNER_ACPX_PROFILES,
  taskcoreRunnerTransitionConfig,
  isTaskcoreRunnerProvider,
  resolveTaskcoreRunnerModel,
  resolveTaskcoreRunnerPermissionMode,
  resolveTaskcoreRunnerCursorMode,
} from "./taskcore-runner-permissions.js";

describe("Taskcore Runner permission defaults", () => {
  it("exposes qualified Kimi Code and Google Antigravity with explicit runtime credentials", () => {
    expect(TASKCORE_RUNNER_ACPX_PROFILES.find(profile => profile.value === "kimi"))
      .toMatchObject({ qualified: true, credentialEnvironment: ["KIMI_API_KEY"] });
    expect(TASKCORE_RUNNER_ACPX_PROFILES.find(profile => profile.value === "antigravity"))
      .toMatchObject({ qualified: true, credentialEnvironment: ["GEMINI_API_KEY"] });
  });
  it("marks Pi and Copilot qualified with their provider credential bindings", () => {
    expect(TASKCORE_RUNNER_ACPX_PROFILES.find(profile => profile.value === "pi"))
      .toMatchObject({ qualified: true, credentialEnvironment: expect.arrayContaining(["OPENROUTER_API_KEY", "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "GEMINI_API_KEY"]) });
    expect(TASKCORE_RUNNER_ACPX_PROFILES.find(profile => profile.value === "copilot"))
      .toMatchObject({ qualified: true, credentialEnvironment: ["COPILOT_GITHUB_TOKEN"] });
  });
  it("defaults Codex to the only qualified non-interactive mode", () => {
    expect(resolveTaskcoreRunnerPermissionMode("codex", undefined)).toBe(
      "never",
    );
    expect(resolveTaskcoreRunnerPermissionMode("codex", "on-request")).toBe("never");
    expect(resolveTaskcoreRunnerPermissionMode("codex", "untrusted")).toBe("never");
  });

  it("defaults Claude and OpenCode to full auto", () => {
    expect(resolveTaskcoreRunnerPermissionMode("opencode", undefined)).toBe(
      "allow",
    );
    expect(resolveTaskcoreRunnerPermissionMode("acpx", undefined)).toBe(
      "approve-all",
    );
  });

  it.each(["approve-taskcore", "approve-reads", "deny-all", "approve-all"])("preserves explicit Claude %s settings", (mode) => {
    expect(resolveTaskcoreRunnerPermissionMode("acpx", mode)).toBe(mode);
  });

  it.each([
    ["claude_local", "acpxPermissionMode", "approve-all"],
    ["codex_local", "codexPermissionMode", "never"],
    ["opencode_local", "opencodePermissionMode", "allow"],
    ["pi_local", "acpxPermissionMode", "approve-all"],
    ["grok_local", "acpxPermissionMode", "approve-all"],
  ])("uses full auto when converting %s to the new runner", (adapter, key, value) => {
    expect(taskcoreRunnerTransitionConfig(adapter, undefined)).toMatchObject({ [key]: value });
  });

  it("keeps Pi models explicit during conversion", () => {
    expect(taskcoreRunnerTransitionConfig("pi_local", undefined)).toMatchObject({ provider: "acpx", acpxAgent: "pi", model: "" });
    expect(taskcoreRunnerTransitionConfig("pi_local", "openrouter/provider/model")).toMatchObject({ provider: "acpx", acpxAgent: "pi", model: "openrouter/provider/model" });
  });

  it("keeps Grok's harness and model when converting its adapter", () => {
    expect(taskcoreRunnerTransitionConfig("grok_local", "grok-4.7"))
      .toMatchObject({ provider: "acpx", acpxAgent: "grok", model: "grok-4.7" });
  });

  it.each([undefined, "", "grok-build"])("resolves Grok's legacy default %s to the native model", model => {
    expect(taskcoreRunnerTransitionConfig("grok_local", model)).toMatchObject({ model: "grok-4.7" });
  });

  it("recognizes only exact provider identifiers", () => {
    expect(isTaskcoreRunnerProvider("cursor_cloud")).toBe(true);
    expect(isTaskcoreRunnerProvider("codex")).toBe(true);
    expect(isTaskcoreRunnerProvider("opencode")).toBe(true);
    expect(isTaskcoreRunnerProvider("claude_managed")).toBe(true);
    expect(isTaskcoreRunnerProvider("aws_agentcore")).toBe(true);
    expect(isTaskcoreRunnerProvider("acpx")).toBe(true);
    expect(isTaskcoreRunnerProvider("toString")).toBe(false);
    expect(isTaskcoreRunnerProvider("__proto__")).toBe(false);
  });

  it("keeps managed provider permissions under the qualified profile", () => {
    expect(resolveTaskcoreRunnerPermissionMode("cursor_cloud", "never")).toBe("provider-managed");
    expect(resolveTaskcoreRunnerPermissionMode("claude_managed", "never"))
      .toBe("provider-managed");
    expect(resolveTaskcoreRunnerPermissionMode("aws_agentcore", "approve-all"))
      .toBe("provider-managed");
  });

  it("converts Cursor Cloud without substituting an implicit model or adding command permission controls", () => {
    expect(taskcoreRunnerTransitionConfig("cursor_cloud", "custom-model")).toEqual({ provider: "cursor_cloud", model: "custom-model", lifecycleMode: "per_turn" });
    expect(taskcoreRunnerTransitionConfig("cursor_cloud", undefined)).toEqual({ provider: "cursor_cloud", model: "", lifecycleMode: "per_turn" });
  });

  it("uses the Codex default for missing or blank models", () => {
    expect(resolveTaskcoreRunnerModel("codex", undefined)).toBe(
      TASKCORE_RUNNER_DEFAULT_MODELS.codex,
    );
    expect(resolveTaskcoreRunnerModel("codex", "   ")).toBe(
      TASKCORE_RUNNER_DEFAULT_MODELS.codex,
    );
  });

  it("preserves an explicit Codex model", () => {
    expect(resolveTaskcoreRunnerModel("codex", "gpt-5.5")).toBe("gpt-5.5");
    expect(resolveTaskcoreRunnerModel("codex", "  gpt-5.5  ")).toBe("gpt-5.5");
  });
});


describe("Cursor session mode admission", () => {
  it.each([undefined, "agent", "plan", "ask"])("retains mode %s with an explicit Cursor default", mode => {
    expect(resolveTaskcoreRunnerCursorMode("acpx", "cursor", mode)).toBe(mode ?? "agent");
  });
  it.each([null, "", "auto", "PLAN", true, {}, ["plan"]])("rejects invalid mode %j", mode => {
    expect(() => resolveTaskcoreRunnerCursorMode("acpx", "cursor", mode)).toThrow("Cursor session mode");
  });
  it.each([["codex", "cursor"], ["acpx", "copilot"], ["acpx", "pi"], ["acpx", "claude"]])("rejects mode on %s/%s", (provider, agent) => {
    expect(resolveTaskcoreRunnerCursorMode(provider, agent, undefined)).toBeUndefined();
    expect(() => resolveTaskcoreRunnerCursorMode(provider, agent, "plan")).toThrow("only for Cursor");
  });
});

describe("Pi thinking configuration", () => {
  it.each([undefined, "off", "low", "high", "max"] as const)("persists exact level %s with low as the fresh-config default", value => {
    expect(resolveTaskcoreRunnerPiThinkingLevel("acpx", "pi", value)).toBe(value ?? "low");
  });
  it.each(["medium", "minimal", "xhigh", "", null, 1])("rejects unsupported alias %s", value => {
    expect(() => resolveTaskcoreRunnerPiThinkingLevel("acpx", "pi", value)).toThrow();
  });
  it("rejects foreign provider settings", () => {
    expect(() => resolveTaskcoreRunnerPiThinkingLevel("codex", "pi", "low")).toThrow(/only/);
    expect(() => resolveTaskcoreRunnerPiThinkingLevel("acpx", "cursor", "low")).toThrow(/only/);
    expect(resolveTaskcoreRunnerPiThinkingLevel("codex", undefined, undefined)).toBeUndefined();
  });
});
