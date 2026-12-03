"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  Copy,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useWsStore } from "../hooks/useWs";
import { cn } from "@/lib/utils";

type DirectionFilter = "all" | "sent" | "received";

const RealtimeClientServerLogsTable = () => {
  const { messages, clearMessages } = useWsStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<DirectionFilter>("all");
  const listRef = useRef<HTMLDivElement>(null);

  const filteredMessages = useMemo(() => {
    if (filter === "all") return messages;
    return messages.filter((m) => m.type === filter);
  }, [messages, filter]);

  useEffect(() => {
    if (listRef.current && !selectedId) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [filteredMessages.length, selectedId]);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Message copied");
    } catch {
      toast.error("Failed to copy message");
    }
  };

  const formatTimestamp = (timestamp: Date | string) => {
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(date);
  };

  const formatMessageData = (data: unknown): string => {
    if (typeof data === "string") {
      try {
        return JSON.stringify(JSON.parse(data), null, 2);
      } catch {
        return data;
      }
    }
    if (data === undefined) return "";
    try {
      return JSON.stringify(data, null, 2);
    } catch {
      return String(data);
    }
  };

  return (
    <div className="flex min-h-[260px] flex-1 flex-col overflow-hidden rounded-xl border border-white/[0.07] bg-[#0e1118]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] bg-[#0b0e14] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Clock className="h-3.5 w-3.5 text-zinc-500" />
          <h3 className="text-xs font-semibold text-zinc-200">Message Stream</h3>
          <span className="rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-zinc-400">
            {filteredMessages.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex rounded-lg border border-white/[0.07] bg-[#090b10] p-0.5">
            {(["all", "sent", "received"] as DirectionFilter[]).map((dir) => (
              <button
                key={dir}
                type="button"
                onClick={() => setFilter(dir)}
                className={cn(
                  "rounded-md px-2 py-0.5 text-[11px] font-medium capitalize transition-colors",
                  filter === dir
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-500 hover:text-zinc-300",
                )}
              >
                {dir}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              clearMessages();
              setSelectedId(null);
            }}
            disabled={messages.length === 0}
            className="h-7 w-7 p-0 text-zinc-400 hover:bg-rose-500/10 hover:text-rose-400"
            title="Clear message stream"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={listRef}
        className="min-h-0 max-h-[380px] flex-1 overflow-y-auto p-2.5"
      >
        {filteredMessages.length === 0 ? (
          <div className="flex h-44 flex-col items-center justify-center gap-1.5 text-center">
            <Clock className="h-5 w-5 text-zinc-700" />
            <p className="text-xs font-medium text-zinc-400">No messages yet</p>
            <p className="text-[11px] text-zinc-600">
              Connect to a WebSocket endpoint and send a payload to see live
              traffic.
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {filteredMessages.map((message, index) => {
              const isSelected = selectedId === message.id;
              const isSent = message.type === "sent";
              const formattedData = formatMessageData(message.data);
              const preview =
                typeof message.data === "string" ? message.data : formattedData;

              return (
                <div
                  key={message.id}
                  onClick={() =>
                    setSelectedId((curr) =>
                      curr === message.id ? null : message.id,
                    )
                  }
                  className={cn(
                    "cursor-pointer rounded-lg border border-l-[3px] p-2.5 transition-colors",
                    isSent ? "border-l-sky-500" : "border-l-emerald-500",
                    isSelected
                      ? "border-white/[0.12] bg-white/[0.04]"
                      : "border-white/[0.05] bg-[#0b0e14] hover:bg-white/[0.025]",
                  )}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {isSent ? (
                        <ArrowUpRight className="h-3.5 w-3.5 text-sky-400" />
                      ) : (
                        <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-400" />
                      )}
                      <span
                        className={cn(
                          "text-[11px] font-semibold capitalize",
                          isSent ? "text-sky-400" : "text-emerald-400",
                        )}
                      >
                        {message.type}
                      </span>
                      <span className="font-mono text-[10px] text-zinc-600">
                        #{index + 1}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-zinc-500">
                        {formatTimestamp(message.timestamp)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void copyToClipboard(message.raw || formattedData);
                        }}
                        className="rounded p-1 text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200"
                        title="Copy message"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <div className="rounded-md bg-[#090b10] px-2.5 py-2 font-mono text-xs text-zinc-300">
                    {isSelected ? (
                      <pre className="whitespace-pre-wrap break-all">
                        {formattedData}
                      </pre>
                    ) : (
                      <p className="truncate">{preview}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default RealtimeClientServerLogsTable;
