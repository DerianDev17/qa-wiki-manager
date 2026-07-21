const REALTIME_CLIENT_ID_KEY = "qa-wiki-realtime-client-id";

export type RealtimeConnectionStatus =
  | "disabled"
  | "connecting"
  | "online"
  | "offline";

export interface RealtimeChangeEvent {
  type: "data.changed";
  resource: string;
  action: "create" | "update" | "delete";
  path: string;
  origin_client_id: string | null;
  occurred_at: string;
  sequence: number;
}

export interface RealtimeReadyEvent {
  type: "realtime.ready";
  client_id: string;
  connected_clients: number;
  online_users: number;
}

export interface RealtimePresenceEvent {
  type: "presence.changed";
  connected_clients: number;
  online_users: number;
  occurred_at: string;
}

export type RealtimeServerEvent =
  | RealtimeChangeEvent
  | RealtimeReadyEvent
  | RealtimePresenceEvent
  | { type: "pong" };

interface RealtimeLocation {
  protocol: string;
  host: string;
}

export function buildRealtimeUrl(location: RealtimeLocation): string {
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${location.host}/api/realtime/ws`;
}

export function isRealtimeAuthenticationFailure(code: number): boolean {
  return code === 4401 || code === 4403;
}

export function getRealtimeClientId(): string {
  try {
    const current = sessionStorage.getItem(REALTIME_CLIENT_ID_KEY);
    if (current) return current;

    const generated = globalThis.crypto?.randomUUID?.()
      ?? `client-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    sessionStorage.setItem(REALTIME_CLIENT_ID_KEY, generated);
    return generated;
  } catch {
    return `client-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
}

export function isRealtimeChangeEvent(
  message: unknown,
): message is RealtimeChangeEvent {
  if (!message || typeof message !== "object") return false;
  const candidate = message as Partial<RealtimeChangeEvent>;
  return candidate.type === "data.changed"
    && typeof candidate.resource === "string"
    && typeof candidate.path === "string"
    && typeof candidate.sequence === "number";
}

export function shouldApplyRealtimeEvent(
  message: unknown,
  clientId: string,
): message is RealtimeChangeEvent {
  return isRealtimeChangeEvent(message)
    && message.origin_client_id !== clientId;
}
