"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Loader2,
  Play,
  Square,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { runDirect } from "@/modules/request/action";
import {
  entriesToRecord,
  getMethodStyle,
} from "@/modules/request/utils/method-styles";
import {
  interpolateRecord,
  interpolateVariables,
  useEnvironmentStore,
} from "@/modules/environments/store/useEnvironmentStore";
import { useRequestPlaygroundStore } from "@/modules/request/store/useRequestStore";
import { cn } from "@/lib/utils";

interface RunnerRequestItem {
  id: string;
  name: string;
  method: string;
  url: string;
  headers?: unknown;
  parameters?: unknown;
  body?: unknown;
  collectionId: string;
}

interface RunOutcome {
  request: RunnerRequestItem;
  status: number;
  statusText: string;
  duration: number;
  passed: boolean;
  error?: string;
  responsePreview: string;
}

interface CollectionRunnerModalProps {
  collectionName: string;
  requests: RunnerRequestItem[];
  isOpen: boolean;
  onClose: () => void;
}

export default function CollectionRunnerModal({
  collectionName,
  requests,
  isOpen,
  onClose,
}: CollectionRunnerModalProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<RunOutcome[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const abortRef = useRef(false);

  const openRequestTab = useRequestPlaygroundStore((s) => s.openRequestTab);
  const activeVars = useEnvironmentStore((s) => s.activeVariables);

  const stats = useMemo(() => {
    const passed = results.filter((r) => r.passed).length;
    const failed = results.length - passed;
    const totalMs = results.reduce((sum, r) => sum + r.duration, 0);
    const avgMs = results.length > 0 ? Math.round(totalMs / results.length) : 0;
    return { passed, failed, totalMs, avgMs };
  }, [results]);

  const handleRunAll = async () => {
    if (requests.length === 0) {
      toast.info("This collection has no requests to run");
      return;
    }

    abortRef.current = false;
    setIsRunning(true);
    setResults([]);
    setExpandedId(null);

    const collected: RunOutcome[] = [];

    for (let i = 0; i < requests.length; i++) {
      if (abortRef.current) break;
      setCurrentIndex(i);
      const req = requests[i];

      const resolvedUrl = interpolateVariables(req.url || "", activeVars);
      const resolvedHeaders =
        interpolateRecord(entriesToRecord(req.headers), activeVars) || {};
      const resolvedParams =
        interpolateRecord(entriesToRecord(req.parameters), activeVars) || {};
      const rawBody =
        typeof req.body === "string"
          ? interpolateVariables(req.body, activeVars)
          : req.body;

      try {
        const res = await runDirect({
          id: req.id,
          method: req.method,
          url: resolvedUrl,
          headers: resolvedHeaders,
          parameters: resolvedParams,
          body: rawBody,
        });

        const status = res.result?.status ?? 0;
        const passed = !res.result?.error && status >= 200 && status < 300;
        const preview = res.result?.error
          ? res.result.error
          : typeof res.result?.data === "string"
            ? res.result.data.slice(0, 600)
            : res.result?.data != null
              ? JSON.stringify(res.result.data, null, 2).slice(0, 600)
              : "(empty response)";

        collected.push({
          request: req,
          status,
          statusText: res.result?.statusText || (res.result?.error ? "Error" : ""),
          duration: res.result?.duration ?? 0,
          passed,
          error: res.result?.error,
          responsePreview: preview,
        });
      } catch (err) {
        collected.push({
          request: req,
          status: 0,
          statusText: "Failed",
          duration: 0,
          passed: false,
          error: err instanceof Error ? err.message : "Execution error",
          responsePreview:
            err instanceof Error ? err.message : "Execution error",
        });
      }

      setResults([...collected]);
    }

    setCurrentIndex(-1);
    setIsRunning(false);
    if (!abortRef.current) {
      const passCount = collected.filter((c) => c.passed).length;
      toast.success(
        `Collection run finished: ${passCount}/${collected.length} passed`,
      );
    }
  };

  const handleStop = () => {
    abortRef.current = true;
    setIsRunning(false);
    toast.info("Stopping collection run...");
  };

  const handleExportReport = () => {
    const report = {
      collection: collectionName,
      executedAt: new Date().toISOString(),
      summary: {
        total: results.length,
        passed: stats.passed,
        failed: stats.failed,
        totalDurationMs: stats.totalMs,
        averageDurationMs: stats.avgMs,
      },
      runs: results.map((r) => ({
        name: r.request.name,
        method: r.request.method,
        url: r.request.url,
        status: r.status,
        statusText: r.statusText,
        durationMs: r.duration,
        passed: r.passed,
        error: r.error || null,
      })),
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${collectionName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-report.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Run report exported");
  };

  const progressPct =
    requests.length > 0 ? Math.round((results.length / requests.length) * 100) : 0;

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          abortRef.current = true;
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-2xl overflow-hidden border border-white/[0.08] bg-[#0e1118] p-0 shadow-2xl">
        <DialogHeader className="border-b border-white/[0.06] bg-[#0b0e14] px-5 py-4">
          <div className="flex items-center justify-between gap-4 pr-6">
            <div>
              <DialogTitle className="text-base font-semibold text-white">
                Collection Runner — {collectionName}
              </DialogTitle>
              <DialogDescription className="text-xs text-zinc-400">
                Execute all {requests.length} request
                {requests.length === 1 ? "" : "s"} sequentially with active
                environment variables.
              </DialogDescription>
            </div>

            <div className="flex items-center gap-2">
              {results.length > 0 && !isRunning && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleExportReport}
                  className="h-8 gap-1.5 border-white/[0.08] bg-[#131722] text-xs text-zinc-300 hover:bg-white/[0.06]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Report
                </Button>
              )}

              {isRunning ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={handleStop}
                  className="h-8 gap-1.5 bg-rose-600 text-xs text-white hover:bg-rose-500"
                >
                  <Square className="h-3 w-3 fill-current" />
                  Stop
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  onClick={handleRunAll}
                  disabled={requests.length === 0}
                  className="h-8 gap-1.5 bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Run All
                </Button>
              )}
            </div>
          </div>
        </DialogHeader>

        {/* Summary Metrics & Progress */}
        <div className="space-y-3 border-b border-white/[0.06] bg-[#0b0e14]/50 px-5 py-3">
          <div className="grid grid-cols-4 gap-2">
            <div className="rounded-lg border border-white/[0.06] bg-[#0e1118] px-3 py-2">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                Passed
              </p>
              <p className="mt-0.5 font-mono text-base font-bold text-emerald-400">
                {stats.passed}
              </p>
            </div>
            <div className="rounded-lg border border-white/[0.06] bg-[#0e1118] px-3 py-2">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                Failed
              </p>
              <p className="mt-0.5 font-mono text-base font-bold text-rose-400">
                {stats.failed}
              </p>
            </div>
            <div className="rounded-lg border border-white/[0.06] bg-[#0e1118] px-3 py-2">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                Avg Time
              </p>
              <p className="mt-0.5 font-mono text-base font-bold text-zinc-200">
                {stats.avgMs}ms
              </p>
            </div>
            <div className="rounded-lg border border-white/[0.06] bg-[#0e1118] px-3 py-2">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                Total
              </p>
              <p className="mt-0.5 font-mono text-base font-bold text-indigo-300">
                {stats.totalMs}ms
              </p>
            </div>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-indigo-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Request Rows */}
        <ScrollArea className="h-[360px] p-4">
          <div className="space-y-2">
            {requests.map((req, idx) => {
              const outcome = results[idx];
              const isCurrent = isRunning && currentIndex === idx;
              const style = getMethodStyle(req.method);
              const isExpanded = expandedId === req.id;

              return (
                <div
                  key={req.id}
                  className="overflow-hidden rounded-lg border border-white/[0.06] bg-[#0b0e14]"
                >
                  <div
                    onClick={() =>
                      outcome &&
                      setExpandedId((curr) => (curr === req.id ? null : req.id))
                    }
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5",
                      outcome && "cursor-pointer hover:bg-white/[0.025]",
                    )}
                  >
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center">
                      {isCurrent ? (
                        <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
                      ) : outcome ? (
                        outcome.passed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-400" />
                        )
                      ) : (
                        <Clock className="h-3.5 w-3.5 text-zinc-600" />
                      )}
                    </div>

                    <span
                      className={cn(
                        "w-12 shrink-0 font-mono text-[10px] font-bold",
                        style.text,
                      )}
                    >
                      {req.method}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-zinc-200">
                        {req.name}
                      </p>
                      <p className="truncate font-mono text-[10px] text-zinc-500">
                        {req.url}
                      </p>
                    </div>

                    {outcome && (
                      <div className="flex shrink-0 items-center gap-2 font-mono text-[11px]">
                        <span
                          className={
                            outcome.passed ? "text-emerald-400" : "text-rose-400"
                          }
                        >
                          {outcome.status || "ERR"}
                        </span>
                        <span className="text-zinc-500">
                          {outcome.duration}ms
                        </span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openRequestTab(req);
                        onClose();
                      }}
                      title="Open in tab"
                      className="rounded p-1 text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {isExpanded && outcome && (
                    <div className="border-t border-white/[0.05] bg-[#090b10] p-3">
                      <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all font-mono text-[11px] text-zinc-400">
                        {outcome.responsePreview}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
