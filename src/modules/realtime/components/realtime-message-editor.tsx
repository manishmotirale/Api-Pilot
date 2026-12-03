"use client";

import dynamic from "next/dynamic";
import type { OnMount } from "@monaco-editor/react";
import { AlignLeft, Check, Copy, Send, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useWsStore } from "../hooks/useWs";
import RealtimeClientServerLogsTable from "./realtime-client-server-logs-table";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[180px] items-center justify-center bg-[#0b0e14] text-xs text-zinc-500">
      Loading editor...
    </div>
  ),
});

const RealtimeMessageEditor = () => {
  const { status, draftMessage, setDraftMessage } = useWsStore();
  const [copied, setCopied] = useState(false);

  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);

  useEffect(() => {
    if (!draftMessage) {
      setDraftMessage(
        JSON.stringify(
          {
            type: "ping",
            message: "Hello from API Pilot!",
          },
          null,
          2,
        ),
      );
    }
  }, [draftMessage, setDraftMessage]);

  const handleSendMessage = useCallback(() => {
    const state = useWsStore.getState();

    if (state.status !== "connected") {
      toast.info("Connect to a WebSocket server first");
      return;
    }

    if (!state.draftMessage.trim()) {
      toast.info("Enter a message to send");
      return;
    }

    let messageToSend: string | object = state.draftMessage;
    try {
      messageToSend = JSON.parse(state.draftMessage);
    } catch {
      // Send as plain text
    }

    const ok = state.send(messageToSend);
    if (!ok) {
      toast.error("Failed to send message");
    }
  }, []);

  const handleEditorDidMount: OnMount = useCallback(
    (editor, monaco) => {
      editorRef.current = editor;

      // Always reads fresh Zustand state so shortcut never uses stale closures
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
        handleSendMessage();
      });
    },
    [handleSendMessage],
  );

  const handleFormatJSON = () => {
    if (!draftMessage.trim()) return;
    try {
      setDraftMessage(JSON.stringify(JSON.parse(draftMessage), null, 2));
      toast.success("JSON formatted");
    } catch {
      toast.error("Invalid JSON format");
    }
  };

  const handleCopyMessage = async () => {
    if (!draftMessage) return;
    try {
      await navigator.clipboard.writeText(draftMessage);
      setCopied(true);
      toast.success("Message copied");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const handleClearMessage = () => {
    setDraftMessage("{\n  \n}");
    setTimeout(() => editorRef.current?.focus(), 0);
  };

  const isConnected = status === "connected";

  return (
    <div className="flex flex-1 flex-col gap-4">
      {/* Message Composer Card */}
      <div className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#0e1118]">
        <div className="flex items-center justify-between border-b border-white/[0.06] bg-[#0b0e14] px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold text-zinc-200">
              Message Payload
            </h3>
            <span className="rounded bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
              JSON / Text
            </span>
          </div>

          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={handleFormatJSON}
              title="Format JSON"
              className="h-7 px-2 text-xs text-zinc-400 hover:bg-white/[0.06] hover:text-white"
            >
              <AlignLeft className="h-3.5 w-3.5" />
            </Button>

            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={handleCopyMessage}
              title="Copy message"
              className="h-7 px-2 text-xs text-zinc-400 hover:bg-white/[0.06] hover:text-white"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </Button>

            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={handleClearMessage}
              title="Clear message"
              className="h-7 px-2 text-xs text-zinc-400 hover:bg-rose-500/10 hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <div className="h-[180px] bg-[#0b0e14]">
          <MonacoEditor
            height="180px"
            language="json"
            theme="vs-dark"
            value={draftMessage}
            onChange={(value) => setDraftMessage(value || "")}
            onMount={handleEditorDidMount}
            options={{
              fontSize: 13,
              lineHeight: 20,
              fontFamily:
                "var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, Menlo, monospace",
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              wordWrap: "on",
              automaticLayout: true,
              tabSize: 2,
              lineNumbers: "on",
              padding: { top: 10, bottom: 10 },
            }}
          />
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.06] bg-[#0b0e14] px-3.5 py-2">
          <span className="text-[11px] text-zinc-500">
            Press{" "}
            <kbd className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
              Ctrl + Enter
            </kbd>{" "}
            to send
          </span>

          <Button
            type="button"
            size="sm"
            onClick={handleSendMessage}
            disabled={!isConnected}
            className="h-8 gap-1.5 bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" />
            Send Message
          </Button>
        </div>
      </div>

      {/* Live Messages Log */}
      <RealtimeClientServerLogsTable />
    </div>
  );
};

export default RealtimeMessageEditor;
