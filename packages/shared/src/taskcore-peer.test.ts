import { describe, expect, it } from "vitest";
import { connectionAgentInstructionsSchema } from "./connection-instructions.js";
import { isSameTaskcoreInstance, taskcorePeerAgentInstructions, taskcorePeerFromMcpUrl, taskcorePeerInstructionTemplate } from "./taskcore-peer.js";

describe("taskcorePeerFromMcpUrl", () => {
  it.each([
    ["https://acme.taskcore.app/mcp/taskcore", "acme", "acme Taskcore"],
    ["https://taskcore.staging.taskcore.app/mcp/taskcore/", "staging", "staging Taskcore"],
    ["https://pc.example.com/mcp/taskcore", "pc", "pc Taskcore"],
    ["https://example.com/mcp/taskcore", "example", "example Taskcore"],
    ["http://localhost:3101/mcp/taskcore", "localhost-3101", "localhost-3101 Taskcore"],
    ["http://127.0.0.1:3101/mcp/taskcore", "127-0-0-1-3101", "127-0-0-1-3101 Taskcore"],
    ["https://taskcore.app/mcp/taskcore", "taskcore", "Taskcore taskcore.app"],
  ])("names %s after the instance it reaches", (url, label, name) => {
    expect(taskcorePeerFromMcpUrl(url)).toMatchObject({ label, name });
  });

  it("derives a tool prefix from the address, with the distinctive part first", () => {
    expect(taskcorePeerFromMcpUrl("https://acme.taskcore.app/mcp/taskcore")?.toolNamespace).toBe("acme-taskcore");
    expect(taskcorePeerFromMcpUrl("https://taskcore.app/mcp/taskcore")?.toolNamespace).toBe("taskcore");
  });

  it.each([
    "https://acme.taskcore.app/mcp",
    "https://acme.taskcore.app/mcp/taskcore/extra",
    "https://mcp.example.com/sse",
    "ftp://acme.taskcore.app/mcp/taskcore",
    "not a url",
    "",
    null,
  ])("ignores %s", (url) => {
    expect(taskcorePeerFromMcpUrl(url)).toBeNull();
  });
});

describe("isSameTaskcoreInstance", () => {
  const peer = (url: string) => taskcorePeerFromMcpUrl(url)!;

  it("matches the instance's own public origin", () => {
    expect(isSameTaskcoreInstance(peer("https://acme.taskcore.app/mcp/taskcore"), [null, "https://acme.taskcore.app"])).toBe(true);
  });

  it("treats loopback hostnames on the same port as the same instance", () => {
    expect(isSameTaskcoreInstance(peer("http://127.0.0.1:3100/mcp/taskcore"), ["http://localhost:3100"])).toBe(true);
  });

  it("keeps another local instance on a different port distinct", () => {
    expect(isSameTaskcoreInstance(peer("http://localhost:3101/mcp/taskcore"), ["http://localhost:3100"])).toBe(false);
  });

  it("keeps another hosted instance distinct", () => {
    expect(isSameTaskcoreInstance(peer("https://bob.taskcore.app/mcp/taskcore"), ["https://acme.taskcore.app", "not a url"])).toBe(false);
  });
});

describe("taskcorePeerAgentInstructions", () => {
  it("names the other instance, steers own work back home, and fits the instruction limits", () => {
    const instructions = taskcorePeerAgentInstructions(peer());
    expect(connectionAgentInstructionsSchema.parse(instructions)).toEqual(instructions);
    expect(instructions.enabled).toBe(true);
    expect(instructions.template).toEqual({ id: "taskcore.peer", version: 1 });
    expect(instructions.text).toBe(taskcorePeerInstructionTemplate(peer()).text);
    expect(instructions.text).toContain("https://acme.taskcore.app");
    expect(instructions.text).toContain("not the Taskcore you work in");
    expect(instructions.text).toContain("keep using your own Taskcore tools");
  });

  function peer() {
    return taskcorePeerFromMcpUrl("https://acme.taskcore.app/mcp/taskcore")!;
  }
});
