import { describe, expect, it } from "@effect/vitest";
import * as Schema from "effect/Schema";

import {
  AcpRegistryManagedBinaryUninstallInput,
  AcpRegistryManagedBinaryUninstallResult,
  AcpRegistrySession,
  officialAcpRegistryIconUrlForAgentId,
  resolveAcpProviderIconUrl,
  resolveOfficialAcpRegistryIconUrl,
} from "./acpRegistry.ts";

const decodeUninstallInput = Schema.decodeUnknownSync(AcpRegistryManagedBinaryUninstallInput);
const decodeUninstallResult = Schema.decodeUnknownSync(AcpRegistryManagedBinaryUninstallResult);
const encodeSession = Schema.encodeSync(AcpRegistrySession);
const decodeSession = Schema.decodeUnknownSync(AcpRegistrySession);

describe("ACP Registry contracts", () => {
  it("preserves edge whitespace in native session directory paths", () => {
    const session = {
      sessionId: "s1",
      cwd: "/tmp/project ",
      additionalDirectories: ["/tmp/extra "],
      title: null,
      updatedAt: null,
      importedThreadId: null,
    };
    expect(encodeSession(session)).toEqual(session);
    expect(decodeSession(session)).toEqual(session);
  });

  it("accepts only official Registry icon URLs and safe agent IDs", () => {
    expect(officialAcpRegistryIconUrlForAgentId("antigravity-acp")).toBe(
      "https://cdn.agentclientprotocol.com/registry/v1/latest/antigravity-acp.svg",
    );
    expect(officialAcpRegistryIconUrlForAgentId("../antigravity-acp")).toBeNull();
    expect(
      resolveOfficialAcpRegistryIconUrl(
        "https://cdn.agentclientprotocol.com/registry/v1/latest/pi-acp.svg",
      ),
    ).toBe("https://cdn.agentclientprotocol.com/registry/v1/latest/pi-acp.svg");
    expect(
      resolveOfficialAcpRegistryIconUrl(
        "https://cdn.agentclientprotocol.com.evil/registry/v1/latest/pi-acp.svg",
      ),
    ).toBeNull();
    expect(
      resolveOfficialAcpRegistryIconUrl(
        "https://user@cdn.agentclientprotocol.com/registry/v1/latest/pi-acp.svg",
      ),
    ).toBeNull();
  });

  it("accepts inline image data URLs and official URLs as custom provider icons", () => {
    const svg =
      "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2F%3E";
    expect(resolveAcpProviderIconUrl(`  ${svg}  `)).toBe(svg);
    expect(resolveAcpProviderIconUrl("data:image/png;base64,iVBORw0KGgo=")).toBe(
      "data:image/png;base64,iVBORw0KGgo=",
    );
    expect(
      resolveAcpProviderIconUrl(
        "https://cdn.agentclientprotocol.com/registry/v1/latest/pi-acp.svg",
      ),
    ).toBe("https://cdn.agentclientprotocol.com/registry/v1/latest/pi-acp.svg");
    expect(resolveAcpProviderIconUrl("https://example.com/icon.svg")).toBeNull();
    expect(resolveAcpProviderIconUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(resolveAcpProviderIconUrl("javascript:alert(1)")).toBeNull();
    expect(resolveAcpProviderIconUrl(`data:image/png;base64,${"A".repeat(40_000)}`)).toBeNull();
    expect(resolveAcpProviderIconUrl("   ")).toBeNull();
  });

  it("decodes managed binary uninstall payloads and rejects unsafe agent IDs", () => {
    expect(decodeUninstallInput({ agentId: "  example-agent  " })).toEqual({
      agentId: "example-agent",
    });
    expect(decodeUninstallResult({ agentId: "example-agent", removed: false })).toEqual({
      agentId: "example-agent",
      removed: false,
    });
    expect(() => decodeUninstallInput({ agentId: "../example-agent" })).toThrow();
  });
});
