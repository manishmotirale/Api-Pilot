"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertCircle, Loader2, Plug, PlugZap, X } from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { useWsStore } from "../hooks/useWs";
import { cn } from "@/lib/utils";

const QUICK_WS_PRESETS = [
  { label: "Postman Echo", url: "wss://ws.postman-echo.com/raw" },
  { label: "Echo WebSocket", url: "wss://echo.websocket.org" },
  { label: "Localhost :8080", url: "ws://localhost:8080" },
];

const RealtimeConnectionBar = () => {
  const {
    status,
    isConnected,
    error,
    url: connectedUrl,
    reconnectAttempts,
    maxReconnectAttempts,
    connect,
    disconnect,
  } = useWsStore();

  const [draftUrl, setDraftUrl] = useState<string | null>(null);
  const url =
    draftUrl ?? connectedUrl ?? "wss://ws.postman-echo.com/raw";

  const isBusy = status === "connecting" || status === "reconnecting";

  const onConnectToggle = useCallback(() => {
    if (isConnected || isBusy) {
      disconnect();
      toast.info(isConnected ? "WebSocket disconnected" : "Connection cancelled");
      return;
    }

    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      toast.error("Please enter a WebSocket URL");
      return;
    }

    if (!/^wss?:\/\//i.test(trimmedUrl)) {
      toast.error("WebSocket URL must start with ws:// or wss://");
      return;
    }

    connect(trimmedUrl, {
      onOpen: () => {
        toast.success("WebSocket connected");
      },
      autoReconnect: true,
      reconnectDelay: 2500,
    });
  }, [url, isConnected, isBusy, connect, disconnect]);

  const statusColor =
    status === "connected"
      ? "bg-emerald-500"
      : isBusy
        ? "bg-amber-500 animate-pulse"
        : status === "error"
          ? "bg-rose-500"
          : "bg-zinc-600";

  return (
    <div className="space-y-2.5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center overflow-hidden rounded-lg border border-white/[0.09] bg-[#0e1118] focus-within:border-indigo-500/50 focus-within:ring-2 focus-within:ring-indigo-500/15">
          <span className="flex h-10 items-center border-r border-white/[0.08] bg-white/[0.02] px-3 font-mono text-[11px] font-bold text-cyan-400">
            WS
          </span>
          <Input
            value={url}
            onChange={(e) => setDraftUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onConnectToggle();
              }
            }}
            placeholder="wss://ws.postman-echo.com/raw"
            disabled={isConnected}
            className="h-10 flex-1 rounded-none border-0 bg-transparent px-3 font-mono text-xs text-zinc-100 shadow-none placeholder:text-zinc-600 focus-visible:ring-0 sm:text-[13px]"
          />
          <div className="hidden items-center gap-1.5 pr-3 text-[11px] text-zinc-400 md:flex">
            <span className={cn("h-2 w-2 rounded-full", statusColor)} />
            <span className="capitalize">
              {status === "reconnecting"
                ? `Reconnecting (${reconnectAttempts}/${maxReconnectAttempts})`
                : status}
            </span>
          </div>
        </div>

        <Button
          type="button"
          onClick={onConnectToggle}
          className={cn(
            "h-10 min-w-[126px] gap-1.5 rounded-lg px-4 text-xs font-semibold text-white transition-colors",
            isConnected
              ? "bg-rose-600 hover:bg-rose-500"
              : isBusy
                ? "bg-amber-600 hover:bg-amber-500"
                : "bg-indigo-600 hover:bg-indigo-500",
          )}
        >
          {isConnected ? (
            <>
              <Plug className="h-3.5 w-3.5" />
              Disconnect
            </>
          ) : isBusy ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Cancel
            </>
          ) : status === "error" ? (
            <>
              <AlertCircle className="h-3.5 w-3.5" />
              Retry
            </>
          ) : (
            <>
              <PlugZap className="h-3.5 w-3.5" />
              Connect
            </>
          )}
        </Button>
      </div>

      {/* Presets & Error row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-zinc-500">Quick servers:</span>
          {QUICK_WS_PRESETS.map((preset) => (
            <button
              key={preset.url}
              type="button"
              disabled={isConnected}
              onClick={() => setDraftUrl(preset.url)}
              className="rounded-md border border-white/[0.06] bg-white/[0.02] px-2 py-0.5 font-mono text-[10px] text-zinc-400 transition-colors hover:border-indigo-500/30 hover:bg-indigo-500/10 hover:text-indigo-300 disabled:opacity-40"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="flex items-center gap-1.5 text-xs text-rose-400">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
            <button
              type="button"
              onClick={() => useWsStore.getState().setError(null)}
              className="text-zinc-500 hover:text-zinc-300"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default RealtimeConnectionBar;
