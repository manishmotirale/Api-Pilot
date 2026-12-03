"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Filter,
  History,
  RotateCcw,
  Search,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { useWorkspaceStore } from "@/modules/layout/store";
import {
  useClearWorkspaceHistory,
  useWorkspaceRequestHistory,
} from "../hooks/request";
import { useRequestPlaygroundStore } from "../store/useRequestStore";
import { getMethodStyle } from "../utils/method-styles";
import { cn } from "@/lib/utils";

const RequestHistory = () => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMethod, setFilterMethod] = useState<string | null>(null);

  const { selectedWorkspace } = useWorkspaceStore();
  const { data: dbHistory } = useWorkspaceRequestHistory(selectedWorkspace?.id);
  const { mutateAsync: clearDbHistory, isPending: isClearing } =
    useClearWorkspaceHistory(selectedWorkspace?.id);

  const { localHistory, clearLocalHistory, openRequestTab, addTab } =
    useRequestPlaygroundStore();

  const historyItems = useMemo(() => {
    const items: Array<{
      id: string;
      requestId?: string;
      collectionId?: string;
      name: string;
      method: string;
      url: string;
      headers?: unknown;
      parameters?: unknown;
      body?: unknown;
      status: number;
      statusText: string;
      timestamp: Date;
      duration: number;
    }> = [];

    for (const local of localHistory) {
      items.push({
        ...local,
        timestamp: new Date(local.timestamp),
      });
    }

    for (const run of dbHistory || []) {
      const ts = new Date(run.createdAt);
      const duplicate = items.some(
        (i) =>
          i.requestId === run.requestId &&
          Math.abs(i.timestamp.getTime() - ts.getTime()) < 5000,
      );
      if (!duplicate && run.request) {
        items.push({
          id: run.id,
          requestId: run.request.id,
          collectionId: run.request.collectionId,
          name: run.request.name,
          method: run.request.method,
          url: run.request.url,
          headers: run.request.headers,
          parameters: run.request.parameters,
          body: run.request.body,
          status: run.status,
          statusText: run.statusText || "",
          timestamp: ts,
          duration: run.durationMs || 0,
        });
      }
    }

    return items.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }, [localHistory, dbHistory]);

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return historyItems.filter((item) => {
      const matchesSearch =
        !q ||
        item.url.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.method.toLowerCase().includes(q);
      const matchesFilter = !filterMethod || item.method === filterMethod;
      return matchesSearch && matchesFilter;
    });
  }, [historyItems, searchQuery, filterMethod]);

  const getStatusIcon = (status: number) => {
    if (status >= 200 && status < 300) {
      return <CheckCircle2 className="h-4 w-4 text-emerald-400" />;
    }
    if (status >= 400 && status < 500) {
      return <AlertCircle className="h-4 w-4 text-amber-400" />;
    }
    if (status >= 500 || status === 0) {
      return <XCircle className="h-4 w-4 text-rose-400" />;
    }
    return <Clock className="h-4 w-4 text-sky-400" />;
  };

  const getStatusColor = (status: number) => {
    if (status >= 200 && status < 300) return "text-emerald-400";
    if (status >= 400 && status < 500) return "text-amber-400";
    if (status >= 500 || status === 0) return "text-rose-400";
    return "text-sky-400";
  };

  const formatTimestamp = (date: Date) => {
    const diff = Math.max(0, openedAt - date.getTime());
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  const handleClear = async () => {
    clearLocalHistory();
    try {
      await clearDbHistory();
      toast.success("Request history cleared");
    } catch {
      toast.info("Local history cleared");
    }
  };

  const handleReplay = (item: (typeof historyItems)[number]) => {
    if (item.requestId) {
      openRequestTab({
        id: item.requestId,
        name: item.name,
        method: item.method,
        url: item.url,
        headers: item.headers,
        parameters: item.parameters,
        body: item.body,
        collectionId: item.collectionId,
      });
    } else {
      addTab({
        title: item.name,
        method: item.method,
        url: item.url,
        headers: typeof item.headers === "string" ? item.headers : "[]",
        parameters:
          typeof item.parameters === "string" ? item.parameters : "[]",
        body: typeof item.body === "string" ? item.body : "",
      });
    }
    setOpen(false);
    router.push("/");
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setOpenedAt(Date.now());
    }
    setOpen(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <button
        type="button"
        onClick={() => handleOpenChange(true)}
        title="Request History"
        className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#131722] text-zinc-400 transition-colors hover:border-white/[0.15] hover:text-zinc-100"
      >
        <History className="h-3.5 w-3.5" />
        {historyItems.length > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 font-mono text-[9px] font-bold text-white">
            {historyItems.length > 99 ? "99+" : historyItems.length}
          </span>
        )}
      </button>

      <DialogContent className="sm:max-w-2xl overflow-hidden border border-white/[0.08] bg-[#0e1118] p-0 shadow-2xl">
        <DialogHeader className="border-b border-white/[0.06] bg-[#0b0e14] px-5 py-4">
          <DialogTitle className="flex items-center gap-2.5 text-base font-semibold text-white">
            <History className="h-4 w-4 text-indigo-400" />
            Request History
          </DialogTitle>
          <DialogDescription className="text-xs text-zinc-400">
            Click any previous request to reopen it in the playground.
          </DialogDescription>
        </DialogHeader>

        {/* Search & Filter */}
        <div className="flex items-center gap-2 border-b border-white/[0.06] bg-[#0b0e14]/60 px-4 py-3">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <Input
              placeholder="Filter by URL, name, or method..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 border-white/[0.08] bg-[#131722] pl-8 text-xs text-zinc-100 placeholder:text-zinc-600"
            />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger
              className={cn(
                "flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors",
                filterMethod
                  ? "border-indigo-500/40 bg-indigo-500/15 text-indigo-300"
                  : "border-white/[0.08] bg-[#131722] text-zinc-400 hover:text-zinc-200",
              )}
            >
              <Filter className="h-3.5 w-3.5" />
              <span>{filterMethod || "All"}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-36 border-white/[0.08] bg-[#11151f]"
            >
              <DropdownMenuItem
                onClick={() => setFilterMethod(null)}
                className="cursor-pointer text-xs"
              >
                All Methods
              </DropdownMenuItem>
              {["GET", "POST", "PUT", "PATCH", "DELETE"].map((method) => (
                <DropdownMenuItem
                  key={method}
                  onClick={() => setFilterMethod(method)}
                  className={cn(
                    "cursor-pointer font-mono text-xs font-semibold",
                    getMethodStyle(method).text,
                  )}
                >
                  {method}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleClear}
            disabled={isClearing || historyItems.length === 0}
            title="Clear history"
            className="h-8 w-8 border-white/[0.08] bg-[#131722] text-zinc-400 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>

        {/* History List */}
        <ScrollArea className="h-[420px] p-3">
          {filteredHistory.length === 0 ? (
            <div className="flex h-[360px] flex-col items-center justify-center text-center">
              <History className="mb-3 h-7 w-7 text-zinc-700" />
              <p className="text-xs font-medium text-zinc-400">
                No request history found
              </p>
              <p className="mt-1 text-[11px] text-zinc-600">
                Send a request and it will show up here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {filteredHistory.map((item) => {
                const style = getMethodStyle(item.method);
                return (
                  <div
                    key={item.id}
                    onClick={() => handleReplay(item)}
                    className="group flex cursor-pointer items-center gap-3 rounded-lg border border-white/[0.05] bg-[#0b0e14] px-3 py-2.5 transition-colors hover:border-white/[0.12] hover:bg-white/[0.03]"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.03]">
                      {getStatusIcon(item.status)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "rounded border px-1.5 py-0.2 font-mono text-[10px] font-bold",
                            style.text,
                            style.bg,
                            style.border,
                          )}
                        >
                          {item.method}
                        </span>
                        <span
                          className={cn(
                            "font-mono text-xs font-semibold",
                            getStatusColor(item.status),
                          )}
                        >
                          {item.status || "ERR"} {item.statusText}
                        </span>
                        <span className="text-[11px] text-zinc-600">·</span>
                        <span className="font-mono text-[11px] text-zinc-500">
                          {item.duration}ms
                        </span>
                        <span className="ml-auto text-[10px] text-zinc-600">
                          {formatTimestamp(item.timestamp)}
                        </span>
                      </div>
                      <p className="mt-1 truncate font-mono text-xs text-zinc-300">
                        {item.url}
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      title="Open in tab"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleReplay(item);
                      }}
                      className="h-7 w-7 shrink-0 text-zinc-500 opacity-0 transition-opacity hover:text-white group-hover:opacity-100"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default RequestHistory;
