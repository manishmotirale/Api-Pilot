"use client";

import RealtimeConnectionBar from "@/modules/realtime/components/realtime-connection-bar";
import RealtimeMessageEditor from "@/modules/realtime/components/realtime-message-editor";
import { Radio } from "lucide-react";

const RealtimePage = () => {
  return (
    <div className="flex h-full flex-col bg-[#090b10]">
      {/* Header + Connection Bar */}
      <div className="shrink-0 space-y-3 border-b border-white/[0.06] bg-[#0b0e14]/70 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/25 bg-cyan-500/10">
            <Radio className="h-4 w-4 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-white">
              WebSocket Client
            </h1>
            <p className="text-xs text-zinc-500">
              Connect to a live WebSocket endpoint and inspect bidirectional
              frames in real time.
            </p>
          </div>
        </div>

        <RealtimeConnectionBar />
      </div>

      {/* Composer & Stream */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-5">
        <RealtimeMessageEditor />
      </div>
    </div>
  );
};

export default RealtimePage;
