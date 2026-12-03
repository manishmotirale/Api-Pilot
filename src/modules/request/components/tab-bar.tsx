"use client";

import { Plus, Terminal, X } from "lucide-react";
import { useState } from "react";
import { useRequestPlaygroundStore } from "../store/useRequestStore";
import { getMethodStyle } from "../utils/method-styles";
import AddNameModal from "./add-name-modal";
import { cn } from "@/lib/utils";

export default function TabBar() {
  const {
    tabs,
    activeTabId,
    setActiveTab,
    addTab,
    closeTab,
    setImportCurlOpen,
  } = useRequestPlaygroundStore();

  const [renameModalOpen, setRenameModalOpen] = useState(false);
  const [selectedTabId, setSelectedTabId] = useState<string | null>(null);

  const onDoubleClick = (tabId: string) => {
    setSelectedTabId(tabId);
    setRenameModalOpen(true);
  };

  const handleCloseTab = (event: React.MouseEvent, tabId: string) => {
    event.stopPropagation();
    closeTab(tabId);
  };

  return (
    <>
      <div className="flex h-10 min-h-10 items-center border-b border-white/[0.07] bg-[#0b0e14]">
        <div className="flex min-w-0 flex-1 items-center overflow-x-auto scrollbar-none">
          {tabs.map((tab) => {
            const isActive = activeTabId === tab.id;
            const methodStyle = getMethodStyle(tab.method);

            return (
              <div
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                onDoubleClick={() => onDoubleClick(tab.id)}
                onAuxClick={(e) => {
                  if (e.button === 1) {
                    e.preventDefault();
                    closeTab(tab.id);
                  }
                }}
                title={`${tab.title} — Double-click to rename`}
                className={cn(
                  "group relative flex h-10 min-w-[140px] max-w-[220px] cursor-pointer items-center gap-2 border-r border-white/[0.06] px-3 transition-colors select-none",
                  isActive
                    ? "bg-[#090b10] text-zinc-100"
                    : "text-zinc-500 hover:bg-white/[0.025] hover:text-zinc-300",
                )}
              >
                {isActive && (
                  <div className="absolute inset-x-0 top-0 h-[2px] bg-indigo-500" />
                )}

                <span
                  className={cn(
                    "shrink-0 font-mono text-[10px] font-bold tracking-tight",
                    methodStyle.text,
                  )}
                >
                  {tab.method}
                </span>

                <div className="flex min-w-0 flex-1 items-center gap-1.5">
                  <span
                    className={cn(
                      "truncate text-xs font-medium",
                      isActive ? "text-zinc-100" : "text-zinc-400",
                    )}
                  >
                    {tab.title || "Untitled Request"}
                  </span>

                  {tab.unsavedChanges && (
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400"
                      title="Unsaved changes"
                    />
                  )}
                </div>

                <button
                  type="button"
                  title="Close tab"
                  onClick={(event) => handleCloseTab(event, tab.id)}
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded transition-colors",
                    isActive
                      ? "text-zinc-500 hover:bg-white/[0.08] hover:text-zinc-200"
                      : "text-zinc-600 opacity-0 hover:bg-white/[0.08] hover:text-zinc-200 group-hover:opacity-100",
                  )}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setImportCurlOpen(true)}
          title="Import cURL command"
          className="flex h-10 shrink-0 items-center gap-1.5 border-l border-white/[0.06] px-2.5 text-[11px] font-medium text-zinc-400 transition-colors hover:bg-white/[0.05] hover:text-indigo-300"
        >
          <Terminal className="h-3.5 w-3.5" />
          <span className="hidden md:inline">cURL</span>
        </button>

        <button
          type="button"
          onClick={() => addTab()}
          title="New request tab (Ctrl+G)"
          className="flex h-10 w-10 shrink-0 items-center justify-center border-l border-white/[0.06] text-zinc-400 transition-colors hover:bg-white/[0.05] hover:text-white"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {selectedTabId && (
        <AddNameModal
          isModalOpen={renameModalOpen}
          setIsModalOpen={setRenameModalOpen}
          tabId={selectedTabId}
        />
      )}
    </>
  );
}
