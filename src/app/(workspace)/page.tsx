"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, PanelRightClose, PanelRightOpen } from "lucide-react";
import PlaygroundPage from "@/modules/request/components/request-playground";
import TabbedSidebar from "@/modules/workspace/components/sidebar";
import { useGetWorkspace } from "@/modules/workspace/hooks/workspace";
import { useWorkspaceStore } from "@/modules/layout/store";
import { useWorkspace } from "./workspace-context";
import { cn } from "@/lib/utils";

const DEFAULT_SIDEBAR_WIDTH = 340;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 560;

const Page = () => {
  const initialWorkspace = useWorkspace();
  const { selectedWorkspace } = useWorkspaceStore();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
  const [isDragging, setIsDragging] = useState(false);

  const dragStartXRef = useRef(0);
  const dragStartWidthRef = useRef(DEFAULT_SIDEBAR_WIDTH);

  const activeWorkspaceId = selectedWorkspace?.id || initialWorkspace.id;

  const {
    data: currentWorkspace,
    isLoading,
    isError,
  } = useGetWorkspace(activeWorkspaceId);

  const handleResizeStart = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      dragStartXRef.current = e.clientX;
      dragStartWidthRef.current = sidebarWidth;
      setIsDragging(true);
    },
    [sidebarWidth],
  );

  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (e: PointerEvent) => {
      const delta = dragStartXRef.current - e.clientX;
      const nextWidth = Math.min(
        MAX_SIDEBAR_WIDTH,
        Math.max(MIN_SIDEBAR_WIDTH, dragStartWidthRef.current + delta),
      );
      setSidebarWidth(nextWidth);
    };

    const handlePointerUp = () => {
      setIsDragging(false);
    };

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);

    return () => {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [isDragging]);

  if (isError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#090b10]">
        <div className="rounded-xl border border-white/[0.07] bg-[#0e1118] px-6 py-5 text-center">
          <p className="text-sm font-medium text-white">Workspace not found</p>
          <p className="mt-1 text-xs text-zinc-500">
            Please select another workspace from the switcher above.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full overflow-hidden bg-[#090b10]">
      {/* Left Main Area — Request Playground */}
      <div className="min-w-0 flex-1 h-full overflow-hidden">
        <PlaygroundPage />
      </div>

      {/* Resizable Drag Handle + Right Sidebar */}
      {sidebarOpen && (
        <>
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize sidebar"
            onPointerDown={handleResizeStart}
            onDoubleClick={() => setSidebarWidth(DEFAULT_SIDEBAR_WIDTH)}
            title="Drag to resize · Double-click to reset"
            className={cn(
              "group relative z-10 flex w-1 shrink-0 cursor-col-resize items-center justify-center bg-white/[0.06] transition-colors hover:bg-indigo-500/60",
              isDragging && "bg-indigo-500",
            )}
          >
            <div
              className={cn(
                "h-8 w-1 rounded-full bg-zinc-700 opacity-0 transition-opacity group-hover:opacity-100",
                isDragging && "bg-indigo-300 opacity-100",
              )}
            />
          </div>

          <aside
            style={{ width: `${sidebarWidth}px` }}
            className="h-full shrink-0 overflow-hidden bg-[#0b0e14]"
          >
            {isLoading || !currentWorkspace ? (
              <div className="flex h-full items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
              </div>
            ) : (
              <TabbedSidebar currentWorkspace={currentWorkspace} />
            )}
          </aside>
        </>
      )}

      {/* Sidebar Collapse Toggle */}
      <button
        type="button"
        onClick={() => setSidebarOpen((v) => !v)}
        title={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
        className="absolute bottom-3 right-3 z-20 flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#11151f]/90 text-zinc-400 shadow-lg backdrop-blur-md transition-colors hover:border-indigo-500/40 hover:text-white"
      >
        {sidebarOpen ? (
          <PanelRightClose className="h-4 w-4" />
        ) : (
          <PanelRightOpen className="h-4 w-4" />
        )}
      </button>
    </div>
  );
};

export default Page;
