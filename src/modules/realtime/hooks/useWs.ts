import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

type ConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "error"
  | "reconnecting";

export type WsMessage = {
  id: string;
  type: "sent" | "received";
  data: unknown;
  timestamp: Date;
  raw?: string;
};

type WsOptions = {
  onOpen?: (ev: Event) => void;
  onMessage?: (ev: MessageEvent) => void;
  onClose?: (ev: CloseEvent) => void;
  onError?: (ev: Event | Error) => void;
  autoReconnect?: boolean;
  reconnectDelay?: number;
};

interface WsStore {
  ws: WebSocket | null;
  url: string | null;
  status: ConnectionStatus;
  error: string | null;
  messages: WsMessage[];
  options: WsOptions;
  reconnectAttempts: number;
  maxReconnectAttempts: number;
  reconnectTimeoutId: number | null;
  manualDisconnect: boolean;
  draftMessage: string;

  isConnected: boolean;
  isConnecting: boolean;
  isReconnecting: boolean;

  connect: (url: string, options?: WsOptions, isRetry?: boolean) => void;
  disconnect: (code?: number, reason?: string) => void;
  send: (data: string | object) => boolean;
  clearMessages: () => void;
  setError: (error: string | null) => void;
  setDraftMessage: (message: string) => void;
  setStatus: (status: ConnectionStatus) => void;
  addMessage: (message: Omit<WsMessage, "id" | "timestamp">) => void;
  handleReconnect: () => void;
  getReadyState: () => number;
}

export const useWsStore = create<WsStore>()(
  subscribeWithSelector((set, get) => ({
    ws: null,
    url: null,
    status: "disconnected",
    error: null,
    messages: [],
    options: {},
    reconnectAttempts: 0,
    maxReconnectAttempts: 5,
    reconnectTimeoutId: null,
    manualDisconnect: false,
    draftMessage: "",
    isConnected: false,
    isConnecting: false,
    isReconnecting: false,

    connect: (url: string, options: WsOptions = {}, isRetry = false) => {
      const state = get();

      if (state.reconnectTimeoutId) {
        clearTimeout(state.reconnectTimeoutId);
      }

      if (state.ws) {
        state.ws.onclose = null;
        state.ws.onerror = null;
        state.ws.onmessage = null;
        state.ws.onopen = null;
        try {
          state.ws.close(1000, "Reconnecting");
        } catch {
          // ignore
        }
      }

      set({
        url,
        options,
        status: isRetry ? "reconnecting" : "connecting",
        isConnected: false,
        isConnecting: !isRetry,
        isReconnecting: isRetry,
        manualDisconnect: false,
        error: null,
        reconnectTimeoutId: null,
        ...(isRetry ? {} : { reconnectAttempts: 0 }),
      });

      try {
        const ws = new WebSocket(url);

        set({ ws });

        ws.onopen = (event) => {
          set({
            ws,
            status: "connected",
            isConnected: true,
            isConnecting: false,
            isReconnecting: false,
            error: null,
            reconnectAttempts: 0,
          });
          options.onOpen?.(event);
        };

        ws.onmessage = (event) => {
          get().addMessage({
            type: "received",
            data: event.data,
            raw: typeof event.data === "string" ? event.data : String(event.data),
          });
          options.onMessage?.(event);
        };

        ws.onclose = (event) => {
          const current = get();
          set({
            ws: null,
            isConnected: false,
            isConnecting: false,
          });
          options.onClose?.(event);

          if (
            !current.manualDisconnect &&
            options.autoReconnect &&
            event.code !== 1000
          ) {
            get().handleReconnect();
          } else {
            set({
              status: "disconnected",
              isReconnecting: false,
            });
          }
        };

        ws.onerror = (event) => {
          set({
            status: "error",
            isConnected: false,
            isConnecting: false,
            error: "Unable to connect to WebSocket server",
          });
          options.onError?.(event);
        };
      } catch (error) {
        set({
          ws: null,
          status: "error",
          isConnected: false,
          isConnecting: false,
          isReconnecting: false,
          error:
            error instanceof Error
              ? error.message
              : "Invalid WebSocket URL",
        });
        options.onError?.(error as Error);
      }
    },

    disconnect: (code = 1000, reason = "") => {
      const state = get();

      if (state.reconnectTimeoutId) {
        clearTimeout(state.reconnectTimeoutId);
      }

      set({ manualDisconnect: true });

      if (state.ws) {
        state.ws.onclose = null;
        state.ws.onerror = null;
        try {
          state.ws.close(code, reason);
        } catch {
          // ignore
        }
      }

      set({
        ws: null,
        status: "disconnected",
        isConnected: false,
        isConnecting: false,
        isReconnecting: false,
        reconnectTimeoutId: null,
        reconnectAttempts: 0,
        error: null,
      });
    },

    send: (data: string | object) => {
      const state = get();

      if (!state.ws || state.ws.readyState !== WebSocket.OPEN) {
        return false;
      }

      try {
        const message = typeof data === "string" ? data : JSON.stringify(data);
        state.ws.send(message);

        get().addMessage({
          type: "sent",
          data,
          raw: message,
        });

        return true;
      } catch {
        set({ error: "Failed to send message" });
        return false;
      }
    },

    clearMessages: () => set({ messages: [] }),

    setDraftMessage: (message: string) => set({ draftMessage: message }),

    setError: (error: string | null) => set({ error }),

    setStatus: (status: ConnectionStatus) =>
      set({
        status,
        isConnected: status === "connected",
        isConnecting: status === "connecting",
        isReconnecting: status === "reconnecting",
      }),

    addMessage: (message: Omit<WsMessage, "id" | "timestamp">) => {
      const newMessage: WsMessage = {
        ...message,
        id: crypto.randomUUID(),
        timestamp: new Date(),
      };

      set((state) => ({
        messages: [...state.messages, newMessage].slice(-200),
      }));
    },

    handleReconnect: () => {
      const state = get();

      if (state.manualDisconnect) return;

      if (state.reconnectAttempts >= state.maxReconnectAttempts) {
        set({
          status: "error",
          isConnected: false,
          isConnecting: false,
          isReconnecting: false,
          error: `Max reconnection attempts (${state.maxReconnectAttempts}) reached`,
        });
        return;
      }

      const nextAttempt = state.reconnectAttempts + 1;
      const delay =
        (state.options.reconnectDelay || 2500) *
        Math.pow(1.5, state.reconnectAttempts);

      set({
        status: "reconnecting",
        isConnected: false,
        isConnecting: false,
        isReconnecting: true,
        reconnectAttempts: nextAttempt,
      });

      const timeoutId = window.setTimeout(() => {
        const latest = get();
        if (latest.url && !latest.manualDisconnect) {
          latest.connect(latest.url, latest.options, true);
        }
      }, delay);

      set({ reconnectTimeoutId: timeoutId });
    },

    getReadyState: () => {
      const ws = get().ws;
      return ws ? ws.readyState : WebSocket.CLOSED;
    },
  })),
);
