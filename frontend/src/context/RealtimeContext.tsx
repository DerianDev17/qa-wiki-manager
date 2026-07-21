import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useAppStore } from "@/store/appStore";
import { useGtiStore } from "@/store/gtiStore";
import {
  buildRealtimeUrl,
  getRealtimeClientId,
  isRealtimeAuthenticationFailure,
  shouldApplyRealtimeEvent,
  type RealtimeConnectionStatus,
  type RealtimePresenceEvent,
  type RealtimeReadyEvent,
  type RealtimeServerEvent,
} from "@/services/realtime";

interface RealtimeContextValue {
  status: RealtimeConnectionStatus;
  onlineUsers: number;
  lastChangeAt: string | null;
}

const RealtimeContext = createContext<RealtimeContextValue>({
  status: "disabled",
  onlineUsers: 0,
  lastChangeAt: null,
});

const MAX_RECONNECT_DELAY_MS = 30_000;
const HEARTBEAT_INTERVAL_MS = 25_000;
const REFRESH_DEBOUNCE_MS = 150;

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { token, user, logout } = useAuth();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<RealtimeConnectionStatus>("disabled");
  const [onlineUsers, setOnlineUsers] = useState(0);
  const [lastChangeAt, setLastChangeAt] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !user) {
      setStatus("disabled");
      setOnlineUsers(0);
      return;
    }

    const clientId = getRealtimeClientId();
    let socket: WebSocket | null = null;
    let stopped = false;
    let reconnectAttempt = 0;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

    const refreshData = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        setLastChangeAt(new Date().toISOString());
        void queryClient.invalidateQueries();
        void Promise.allSettled([
          useAppStore.getState().fetchAllInitial(),
          useGtiStore.getState().loadFromApi(),
        ]);
      }, REFRESH_DEBOUNCE_MS);
    };

    const updatePresence = (
      event: RealtimeReadyEvent | RealtimePresenceEvent,
    ) => {
      setOnlineUsers(event.online_users);
    };

    const scheduleReconnect = (connect: () => void) => {
      const exponentialDelay = Math.min(
        1000 * 2 ** reconnectAttempt,
        MAX_RECONNECT_DELAY_MS,
      );
      reconnectAttempt += 1;
      reconnectTimer = setTimeout(connect, exponentialDelay);
    };

    const connect = () => {
      if (stopped) return;
      setStatus("connecting");
      socket = new WebSocket(buildRealtimeUrl(window.location));

      socket.onopen = () => {
        socket?.send(JSON.stringify({
          type: "authenticate",
          token,
          client_id: clientId,
        }));
      };

      socket.onmessage = (event) => {
        let message: RealtimeServerEvent;
        try {
          message = JSON.parse(event.data) as RealtimeServerEvent;
        } catch {
          return;
        }

        if (message.type === "realtime.ready") {
          reconnectAttempt = 0;
          setStatus("online");
          updatePresence(message);
          return;
        }
        if (message.type === "presence.changed") {
          updatePresence(message);
          return;
        }
        if (shouldApplyRealtimeEvent(message, clientId)) {
          refreshData();
        }
      };

      socket.onerror = () => socket?.close();
      socket.onclose = (event) => {
        socket = null;
        if (stopped) return;
        if (isRealtimeAuthenticationFailure(event.code)) {
          stopped = true;
          setStatus("disabled");
          setOnlineUsers(0);
          if (heartbeatTimer) clearInterval(heartbeatTimer);
          void logout();
          return;
        }
        setStatus("offline");
        setOnlineUsers(0);
        scheduleReconnect(connect);
      };
    };

    connect();
    heartbeatTimer = setInterval(() => {
      if (socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: "ping" }));
      }
    }, HEARTBEAT_INTERVAL_MS);

    return () => {
      stopped = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (refreshTimer) clearTimeout(refreshTimer);
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      socket?.close(1000, "Client disconnected");
    };
  }, [logout, queryClient, token, user]);

  const value = useMemo(
    () => ({ status, onlineUsers, lastChangeAt }),
    [status, onlineUsers, lastChangeAt],
  );

  return (
    <RealtimeContext.Provider value={value}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime(): RealtimeContextValue {
  return useContext(RealtimeContext);
}
