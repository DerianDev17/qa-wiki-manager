import { describe, expect, it } from "vitest";
import {
  buildRealtimeUrl,
  isRealtimeAuthenticationFailure,
  shouldApplyRealtimeEvent,
  type RealtimeChangeEvent,
} from "@/services/realtime";

describe("realtime helpers", () => {
  it("uses the page host and the matching WebSocket protocol", () => {
    expect(
      buildRealtimeUrl({ protocol: "http:", host: "localhost:3000" }),
    ).toBe("ws://localhost:3000/api/realtime/ws");
    expect(
      buildRealtimeUrl({ protocol: "https:", host: "qa.example.com" }),
    ).toBe("wss://qa.example.com/api/realtime/ws");
  });

  it("applies changes from other clients", () => {
    const event: RealtimeChangeEvent = {
      type: "data.changed",
      resource: "gti",
      action: "update",
      path: "/api/gti/certifications/7",
      origin_client_id: "browser-a",
      occurred_at: "2026-07-21T12:00:00Z",
      sequence: 1,
    };

    expect(shouldApplyRealtimeEvent(event, "browser-b")).toBe(true);
  });

  it("ignores echoes from the same client and malformed messages", () => {
    const event: RealtimeChangeEvent = {
      type: "data.changed",
      resource: "spaces",
      action: "delete",
      path: "/api/spaces/3",
      origin_client_id: "browser-a",
      occurred_at: "2026-07-21T12:00:00Z",
      sequence: 2,
    };

    expect(shouldApplyRealtimeEvent(event, "browser-a")).toBe(false);
    expect(shouldApplyRealtimeEvent({ type: "realtime.ready" }, "browser-a")).toBe(false);
    expect(shouldApplyRealtimeEvent(null, "browser-a")).toBe(false);
  });

  it("recognizes authentication close codes so they are not retried forever", () => {
    expect(isRealtimeAuthenticationFailure(4401)).toBe(true);
    expect(isRealtimeAuthenticationFailure(4403)).toBe(true);
    expect(isRealtimeAuthenticationFailure(1006)).toBe(false);
  });
});
