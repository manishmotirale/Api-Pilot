"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import {
  AlertTriangle,
  Braces,
  Check,
  CheckCircle2,
  Clock,
  Code,
  Copy,
  Download,
  FileText,
  Gauge,
  HardDrive,
  Lightbulb,
  ListFilter,
  Loader2,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  TestTube,
  X,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { RequestTab, useRequestPlaygroundStore } from "../store/useRequestStore";
import { evaluateAssertions } from "../utils/assertions";
import { jsonToTypeScript, jsonToZod } from "../utils/schema-generator";
import { useAnalyzeResponseWithAi } from "@/modules/ai/hooks/ai-suggestion";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-[#0b0e14] text-xs text-zinc-500">
      Loading viewer...
    </div>
  ),
});

export type HeadersMap = Record<string, string>;

export interface RequestRun {
  id: string;
  requestId?: string;
  status?: number;
  statusText?: string | null;
  headers?: HeadersMap | unknown;
  body?: string | object | null;
  durationMs?: number | null;
  createdAt?: string | Date;
}

export interface Result {
  status?: number;
  statusText?: string;
  duration?: number;
  size?: number | string;
  headers?: HeadersMap;
  data?: unknown;
  rawBody?: string;
  error?: string;
}

export interface ResponseData {
  success: boolean;
  error?: string;
  requestRun?: RequestRun | null;
  result?: Result;
}

interface Props {
  tab?: RequestTab;
  responseData: ResponseData | null;
  previousResponse?: ResponseData | null;
  isLoading?: boolean;
}

function getStatusBadgeClass(status?: number): string {
  const value = typeof status === "number" ? status : 0;
  if (value >= 200 && value < 300) {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-400";
  }
  if (value >= 300 && value < 400) {
    return "border-sky-500/30 bg-sky-500/10 text-sky-400";
  }
  if (value >= 400 && value < 500) {
    return "border-amber-500/30 bg-amber-500/10 text-amber-400";
  }
  if (value >= 500 || value === 0) {
    return "border-rose-500/30 bg-rose-500/10 text-rose-400";
  }
  return "border-zinc-700 bg-zinc-800 text-zinc-300";
}

function formatBytes(bytesInput?: number | string): string {
  const bytes = Number(bytesInput ?? 0);
  if (!bytes || Number.isNaN(bytes) || bytes <= 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

function toSafeHeaders(raw: unknown): HeadersMap {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result: HeadersMap = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v !== undefined && v !== null) {
      result[k] = String(v);
    }
  }
  return result;
}

const ResponseViewer = ({
  tab,
  responseData,
  previousResponse,
  isLoading,
}: Props) => {
  const [activeTab, setActiveTab] = useState("json");
  const [copied, setCopied] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const [filterQuery, setFilterQuery] = useState("");
  const [schemaMode, setSchemaMode] = useState<"typescript" | "zod">("typescript");

  const aiAnalysis = useRequestPlaygroundStore((s) =>
    tab?.id ? s.aiAnalysisByTab[tab.id] : undefined,
  );
  const setTabAiAnalysis = useRequestPlaygroundStore((s) => s.setTabAiAnalysis);
  const { mutateAsync: analyzeResponse, isPending: isAnalyzing } =
    useAnalyzeResponseWithAi();

  const status =
    responseData?.result?.status ?? responseData?.requestRun?.status;
  const statusText =
    responseData?.result?.statusText ??
    responseData?.requestRun?.statusText ??
    "";
  const duration =
    responseData?.result?.duration ??
    responseData?.requestRun?.durationMs ??
    undefined;
  const prevDuration =
    previousResponse?.result?.duration ??
    previousResponse?.requestRun?.durationMs ??
    undefined;
  const durationDelta =
    typeof duration === "number" && typeof prevDuration === "number"
      ? duration - prevDuration
      : null;

  const size = responseData?.result?.size;
  const errorMessage = responseData?.result?.error || responseData?.error;

  const responseHeaders = useMemo(
    () =>
      toSafeHeaders(
        responseData?.result?.headers ?? responseData?.requestRun?.headers,
      ),
    [responseData],
  );

  const { formattedBody, rawString, parsedJson, isValidJson } = useMemo(() => {
    const candidate =
      responseData?.result?.data ?? responseData?.requestRun?.body;

    if (candidate === null || candidate === undefined) {
      return {
        formattedBody: "",
        rawString: "",
        parsedJson: null,
        isValidJson: false,
      };
    }

    if (typeof candidate === "string") {
      if (!candidate.trim()) {
        return {
          formattedBody: "",
          rawString: "",
          parsedJson: null,
          isValidJson: false,
        };
      }
      try {
        const parsed = JSON.parse(candidate);
        return {
          formattedBody: JSON.stringify(parsed, null, 2),
          rawString: responseData?.result?.rawBody ?? candidate,
          parsedJson: parsed,
          isValidJson: true,
        };
      } catch {
        return {
          formattedBody: candidate,
          rawString: candidate,
          parsedJson: null,
          isValidJson: false,
        };
      }
    }

    try {
      const pretty = JSON.stringify(candidate, null, 2);
      const compact = responseData?.result?.rawBody ?? JSON.stringify(candidate);
      return {
        formattedBody: pretty,
        rawString: compact,
        parsedJson: candidate,
        isValidJson: true,
      };
    } catch {
      const fallback = String(candidate);
      return {
        formattedBody: fallback,
        rawString: fallback,
        parsedJson: null,
        isValidJson: false,
      };
    }
  }, [responseData]);

  const tabTitle = tab?.title;
  const tabAssertions = tab?.assertions;

  const generatedSchemaCode = useMemo(() => {
    if (!isValidJson || parsedJson === null) {
      return "// Send a request that returns JSON to generate TypeScript & Zod types.";
    }
    const baseName = tabTitle
      ? tabTitle.replace(/[^a-zA-Z0-9]+/g, " ").trim() || "ApiResponse"
      : "ApiResponse";
    return schemaMode === "typescript"
      ? jsonToTypeScript(parsedJson, baseName)
      : jsonToZod(parsedJson, "responseSchema");
  }, [isValidJson, parsedJson, schemaMode, tabTitle]);

  const filteredFormattedBody = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return formattedBody;
    return formattedBody
      .split("\n")
      .filter((line) => line.toLowerCase().includes(q))
      .join("\n");
  }, [formattedBody, filterQuery]);

  const filteredHeaders = useMemo(() => {
    const entries = Object.entries(responseHeaders);
    const q = filterQuery.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      ([k, v]) => k.toLowerCase().includes(q) || v.toLowerCase().includes(q),
    );
  }, [responseHeaders, filterQuery]);

  const customResults = useMemo(() => {
    if (!responseData || !tabAssertions?.length) return [];
    return evaluateAssertions(tabAssertions, {
      status,
      duration,
      headers: responseHeaders,
      parsedJson,
      isValidJson,
      rawBody: rawString,
      errorMessage,
    });
  }, [
    responseData,
    tabAssertions,
    status,
    duration,
    responseHeaders,
    parsedJson,
    isValidJson,
    rawString,
    errorMessage,
  ]);

  const builtInChecks = useMemo(() => {
    if (!responseData) return [];
    const contentTypeHeader = Object.entries(responseHeaders).find(
      ([k]) => k.toLowerCase() === "content-type",
    )?.[1];

    return [
      {
        id: "builtin-net",
        name: "Response received without network error",
        passed: !errorMessage && typeof status === "number" && status > 0,
        actual: errorMessage ? errorMessage : `HTTP ${status}`,
        expected: "Valid HTTP response",
        isCustom: false,
      },
      {
        id: "builtin-2xx",
        name: "Status code is 2xx (Success)",
        passed: typeof status === "number" && status >= 200 && status < 300,
        actual: status ? `${status} ${statusText}`.trim() : "No status",
        expected: "200–299",
        isCustom: false,
      },
      {
        id: "builtin-time",
        name: "Response time is under 2000ms",
        passed: typeof duration === "number" && duration < 2000,
        actual: duration !== undefined ? `${duration} ms` : "Unknown",
        expected: "< 2000 ms",
        isCustom: false,
      },
      {
        id: "builtin-ct",
        name: "Content-Type header is present",
        passed: Boolean(contentTypeHeader),
        actual: contentTypeHeader || "Missing",
        expected: "Present",
        isCustom: false,
      },
      {
        id: "builtin-json",
        name: "Response body is valid JSON",
        passed: isValidJson,
        actual: isValidJson
          ? "Valid JSON"
          : rawString
            ? "Plain text / non-JSON"
            : "Empty body",
        expected: "JSON",
        isCustom: false,
      },
    ];
  }, [
    responseData,
    responseHeaders,
    errorMessage,
    status,
    statusText,
    duration,
    isValidJson,
    rawString,
  ]);

  const allChecks = [...customResults, ...builtInChecks];
  const passedCount = allChecks.filter((t) => t.passed).length;

  const copyToClipboard = async (text: string, label = "Copied to clipboard") => {
    if (!text) {
      toast.info("Nothing to copy");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success(label);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Failed to copy to clipboard");
    }
  };

  const handleDownload = () => {
    const content =
      activeTab === "raw"
        ? rawString
        : activeTab === "types"
          ? generatedSchemaCode
          : formattedBody;
    if (!content) {
      toast.info("No content to download");
      return;
    }
    const ext = activeTab === "types" ? "ts" : isValidJson ? "json" : "txt";
    const mime =
      activeTab === "types"
        ? "text/typescript"
        : isValidJson
          ? "application/json"
          : "text/plain";
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `api-pilot-${Date.now()}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded .${ext} file`);
  };

  const handleAiAnalyze = async () => {
    if (!responseData || !tab) return;
    setActiveTab("ai");
    try {
      const analysis = await analyzeResponse({
        method: tab.method,
        url: tab.url || "/",
        status,
        statusText,
        duration,
        headers: responseHeaders,
        responseBody: rawString || formattedBody,
        error: errorMessage,
      });
      setTabAiAnalysis(tab.id, analysis);
    } catch {
      // handled by mutation onError
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-xl border border-white/[0.07] bg-[#0e1118] p-8 text-center">
        <Loader2 className="mb-3 h-7 w-7 animate-spin text-indigo-400" />
        <p className="text-sm font-medium text-zinc-200">Sending request...</p>
        <p className="mt-1 text-xs text-zinc-500">Waiting for server response</p>
      </div>
    );
  }

  if (!responseData) {
    return (
      <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.08] bg-[#0e1118]/60 p-8 text-center">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.03]">
          <Send className="h-5 w-5 text-zinc-500" />
        </div>
        <p className="text-sm font-medium text-zinc-300">Ready to send</p>
        <p className="mt-1 max-w-xs text-xs text-zinc-500">
          Enter a URL above and click{" "}
          <span className="text-indigo-400">Send</span> or press{" "}
          <kbd className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-zinc-300">
            Enter
          </kbd>{" "}
          to inspect the response, run tests, generate TypeScript/Zod types, or
          analyze with AI.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-[260px] flex-col overflow-hidden rounded-xl border border-white/[0.07] bg-[#0e1118]">
      {/* Top Status & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] bg-[#0b0e14] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-xs font-semibold",
              getStatusBadgeClass(status),
            )}
          >
            {status && status > 0
              ? `${status} ${statusText}`.trim()
              : statusText || "Error"}
          </span>

          <span className="inline-flex items-center gap-1 text-zinc-400">
            <Clock className="h-3.5 w-3.5 text-zinc-500" />
            <span className="font-mono text-zinc-200">
              {duration !== undefined ? `${duration} ms` : "—"}
            </span>
            {durationDelta !== null && durationDelta !== 0 && (
              <span
                title="Latency change vs previous run"
                className={cn(
                  "rounded px-1 py-0.2 font-mono text-[10px]",
                  durationDelta < 0
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-amber-500/10 text-amber-400",
                )}
              >
                {durationDelta > 0 ? `+${durationDelta}ms` : `${durationDelta}ms`}
              </span>
            )}
          </span>

          <span className="inline-flex items-center gap-1 text-zinc-400">
            <HardDrive className="h-3.5 w-3.5 text-zinc-500" />
            <span className="font-mono text-zinc-200">
              {formatBytes(size ?? rawString.length)}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-1">
          {tab && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={handleAiAnalyze}
              disabled={isAnalyzing}
              className="h-7 gap-1.5 rounded-md border border-indigo-500/25 bg-indigo-500/10 px-2.5 text-xs font-medium text-indigo-300 hover:bg-indigo-500/20 hover:text-indigo-200"
            >
              {isAnalyzing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>AI Analyze</span>
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setShowFilter((v) => !v);
              if (showFilter) setFilterQuery("");
            }}
            className={cn(
              "h-7 gap-1 px-2 text-xs text-zinc-400 hover:bg-white/[0.06] hover:text-white",
              showFilter && "bg-indigo-500/15 text-indigo-300",
            )}
          >
            <ListFilter className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Filter</span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() =>
              copyToClipboard(
                activeTab === "raw"
                  ? rawString
                  : activeTab === "types"
                    ? generatedSchemaCode
                    : formattedBody,
              )
            }
            className="h-7 gap-1 px-2 text-xs text-zinc-400 hover:bg-white/[0.06] hover:text-white"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span className="hidden md:inline">{copied ? "Copied" : "Copy"}</span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={handleDownload}
            className="h-7 gap-1 px-2 text-xs text-zinc-400 hover:bg-white/[0.06] hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      {showFilter && (
        <div className="flex items-center gap-2 border-b border-white/[0.06] bg-[#0b0e14]/70 px-3.5 py-2">
          <Search className="h-3.5 w-3.5 text-zinc-500" />
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filter response lines or headers..."
            autoFocus
            className="h-6 flex-1 bg-transparent font-mono text-xs text-zinc-200 outline-none placeholder:text-zinc-600"
          />
          {filterQuery && (
            <button
              type="button"
              onClick={() => setFilterQuery("")}
              className="text-zinc-500 hover:text-zinc-300"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(String(val))}
        className="flex min-h-0 flex-1 flex-col gap-0"
      >
        <div className="border-b border-white/[0.06] px-3">
          <TabsList
            variant="line"
            className="h-9 w-full justify-start gap-1 overflow-x-auto rounded-none bg-transparent p-0 scrollbar-none"
          >
            <TabsTrigger
              value="json"
              className="flex-none rounded-none border-b-2 border-transparent px-3 py-2 text-xs font-medium text-zinc-400 hover:text-zinc-200 data-active:border-indigo-500 data-active:bg-transparent data-active:text-white after:hidden"
            >
              <Code className="mr-1.5 h-3.5 w-3.5" />
              Pretty
            </TabsTrigger>

            <TabsTrigger
              value="raw"
              className="flex-none rounded-none border-b-2 border-transparent px-3 py-2 text-xs font-medium text-zinc-400 hover:text-zinc-200 data-active:border-indigo-500 data-active:bg-transparent data-active:text-white after:hidden"
            >
              <FileText className="mr-1.5 h-3.5 w-3.5" />
              Raw
            </TabsTrigger>

            <TabsTrigger
              value="headers"
              className="flex-none rounded-none border-b-2 border-transparent px-3 py-2 text-xs font-medium text-zinc-400 hover:text-zinc-200 data-active:border-indigo-500 data-active:bg-transparent data-active:text-white after:hidden"
            >
              Headers
              <span className="ml-1.5 rounded-full bg-white/[0.07] px-1.5 py-0.2 text-[10px] text-zinc-300">
                {Object.keys(responseHeaders).length}
              </span>
            </TabsTrigger>

            <TabsTrigger
              value="types"
              className="flex-none rounded-none border-b-2 border-transparent px-3 py-2 text-xs font-medium text-zinc-400 hover:text-zinc-200 data-active:border-indigo-500 data-active:bg-transparent data-active:text-white after:hidden"
            >
              <Braces className="mr-1.5 h-3.5 w-3.5" />
              Types
            </TabsTrigger>

            <TabsTrigger
              value="test"
              className="flex-none rounded-none border-b-2 border-transparent px-3 py-2 text-xs font-medium text-zinc-400 hover:text-zinc-200 data-active:border-indigo-500 data-active:bg-transparent data-active:text-white after:hidden"
            >
              <TestTube className="mr-1.5 h-3.5 w-3.5" />
              Checks
              <span
                className={cn(
                  "ml-1.5 rounded-full px-1.5 py-0.2 text-[10px] font-semibold",
                  passedCount === allChecks.length
                    ? "bg-emerald-500/15 text-emerald-400"
                    : "bg-amber-500/15 text-amber-400",
                )}
              >
                {passedCount}/{allChecks.length}
              </span>
            </TabsTrigger>

            <TabsTrigger
              value="ai"
              className="flex-none rounded-none border-b-2 border-transparent px-3 py-2 text-xs font-medium text-zinc-400 hover:text-zinc-200 data-active:border-indigo-500 data-active:bg-transparent data-active:text-white after:hidden"
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5 text-indigo-400" />
              AI Insights
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Pretty Body */}
        <TabsContent value="json" className="mt-0 min-h-[260px] flex-1">
          {errorMessage ? (
            <div className="flex h-[320px] flex-col items-center justify-center p-8 text-center">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10">
                <AlertTriangle className="h-5 w-5 text-rose-400" />
              </div>
              <h4 className="text-sm font-semibold text-rose-300">
                Request Failed
              </h4>
              <p className="mt-1.5 max-w-md font-mono text-xs text-zinc-400">
                {errorMessage}
              </p>
              {tab && (
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAiAnalyze}
                  disabled={isAnalyzing}
                  className="mt-4 gap-1.5 bg-indigo-600 text-xs text-white hover:bg-indigo-500"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Diagnose with AI
                </Button>
              )}
            </div>
          ) : (
            <div className="h-[320px] w-full">
              <MonacoEditor
                height="100%"
                language={isValidJson ? "json" : "plaintext"}
                value={filteredFormattedBody || "// Empty response body"}
                theme="vs-dark"
                options={{
                  readOnly: true,
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  fontSize: 13,
                  lineHeight: 20,
                  wordWrap: "on",
                  fontFamily:
                    "var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, Menlo, monospace",
                  lineNumbers: "on",
                  glyphMargin: false,
                  folding: true,
                  padding: { top: 12, bottom: 12 },
                  renderLineHighlight: "none",
                }}
              />
            </div>
          )}
        </TabsContent>

        {/* Raw Body */}
        <TabsContent value="raw" className="mt-0 min-h-[260px] flex-1">
          <div className="h-[320px] w-full">
            <MonacoEditor
              height="100%"
              language="plaintext"
              value={rawString || errorMessage || ""}
              theme="vs-dark"
              options={{
                readOnly: true,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                fontSize: 13,
                lineHeight: 20,
                wordWrap: "on",
                fontFamily:
                  "var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, Menlo, monospace",
                lineNumbers: "on",
                glyphMargin: false,
                padding: { top: 12, bottom: 12 },
                renderLineHighlight: "none",
              }}
            />
          </div>
        </TabsContent>

        {/* Headers */}
        <TabsContent value="headers" className="mt-0 flex-1">
          <ScrollArea className="h-[320px]">
            <div className="p-3.5">
              {filteredHeaders.length === 0 ? (
                <div className="flex h-40 items-center justify-center text-xs text-zinc-500">
                  No response headers available.
                </div>
              ) : (
                <div className="divide-y divide-white/[0.05] overflow-hidden rounded-lg border border-white/[0.06] bg-[#0b0e14]">
                  {filteredHeaders.map(([key, value]) => (
                    <div
                      key={key}
                      className="group flex items-start justify-between gap-4 px-3.5 py-2.5 hover:bg-white/[0.02]"
                    >
                      <div className="grid min-w-0 flex-1 gap-1 sm:grid-cols-[200px_1fr] sm:gap-4">
                        <span className="truncate font-mono text-xs font-medium text-indigo-300">
                          {key}
                        </span>
                        <span className="break-all font-mono text-xs text-zinc-300">
                          {value}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          copyToClipboard(`${key}: ${value}`, "Header copied")
                        }
                        className="shrink-0 rounded p-1 text-zinc-500 opacity-0 transition-all hover:bg-white/[0.06] hover:text-white group-hover:opacity-100"
                        title="Copy header"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        {/* TypeScript / Zod Schema Generator */}
        <TabsContent value="types" className="mt-0 flex-1">
          <div className="flex items-center justify-between border-b border-white/[0.06] bg-[#0b0e14]/70 px-3.5 py-2">
            <div className="flex items-center gap-1 rounded-lg border border-white/[0.07] bg-[#090b10] p-0.5">
              <button
                type="button"
                onClick={() => setSchemaMode("typescript")}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                  schemaMode === "typescript"
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200",
                )}
              >
                TypeScript Interface
              </button>
              <button
                type="button"
                onClick={() => setSchemaMode("zod")}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                  schemaMode === "zod"
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200",
                )}
              >
                Zod Schema
              </button>
            </div>

            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() =>
                copyToClipboard(
                  generatedSchemaCode,
                  `${schemaMode === "typescript" ? "TypeScript" : "Zod"} schema copied`,
                )
              }
              className="h-7 gap-1 px-2 text-xs text-zinc-400 hover:bg-white/[0.06] hover:text-white"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Schema
            </Button>
          </div>
          <div className="h-[276px] w-full">
            <MonacoEditor
              height="100%"
              language="typescript"
              value={generatedSchemaCode}
              theme="vs-dark"
              options={{
                readOnly: true,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                fontSize: 13,
                lineHeight: 20,
                wordWrap: "on",
                fontFamily:
                  "var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, Menlo, monospace",
                lineNumbers: "on",
                padding: { top: 12, bottom: 12 },
                renderLineHighlight: "none",
              }}
            />
          </div>
        </TabsContent>

        {/* Checks & Custom Assertions */}
        <TabsContent value="test" className="mt-0 flex-1">
          <ScrollArea className="h-[320px]">
            <div className="space-y-2.5 p-4">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {passedCount === allChecks.length ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-amber-400" />
                  )}
                  <span className="text-xs font-semibold text-zinc-200">
                    {passedCount} of {allChecks.length} checks passed
                    {customResults.length > 0 &&
                      ` (${customResults.length} custom)`}
                  </span>
                </div>
              </div>

              {allChecks.map((test) => (
                <div
                  key={test.id}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5",
                    test.passed
                      ? "border-emerald-500/15 bg-emerald-500/[0.04]"
                      : "border-rose-500/20 bg-rose-500/[0.05]",
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-medium text-zinc-200">
                        {test.name}
                      </p>
                      {test.isCustom && (
                        <span className="rounded bg-indigo-500/15 px-1.5 py-0.2 text-[9px] font-semibold uppercase text-indigo-300">
                          Custom
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-zinc-500">
                      Actual: {test.actual}
                      {!test.passed && test.expected
                        ? ` · Expected: ${test.expected}`
                        : ""}
                    </p>
                  </div>
                  {test.passed ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        </TabsContent>

        {/* AI Insights */}
        <TabsContent value="ai" className="mt-0 flex-1">
          <ScrollArea className="h-[320px]">
            <div className="p-4">
              {isAnalyzing ? (
                <div className="flex h-56 flex-col items-center justify-center gap-2.5 text-center">
                  <Loader2 className="h-6 w-6 animate-spin text-indigo-400" />
                  <p className="text-xs font-medium text-zinc-200">
                    Analyzing response payload, headers & latency...
                  </p>
                </div>
              ) : !aiAnalysis ? (
                <div className="flex h-56 flex-col items-center justify-center text-center">
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-500/25 bg-indigo-500/10">
                    <Sparkles className="h-5 w-5 text-indigo-400" />
                  </div>
                  <p className="text-xs font-semibold text-zinc-200">
                    AI Response Diagnostics
                  </p>
                  <p className="mt-1 max-w-sm text-[11px] text-zinc-500">
                    Explain this response, diagnose HTTP errors, audit security
                    headers, and get concrete fixes in one click.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleAiAnalyze}
                    className="mt-4 gap-1.5 bg-indigo-600 text-xs text-white hover:bg-indigo-500"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Analyze Response
                  </Button>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {/* Summary Banner */}
                  <div
                    className={cn(
                      "rounded-lg border p-3.5",
                      aiAnalysis.healthStatus === "healthy"
                        ? "border-emerald-500/20 bg-emerald-500/[0.05]"
                        : aiAnalysis.healthStatus === "warning"
                          ? "border-amber-500/20 bg-amber-500/[0.05]"
                          : "border-rose-500/20 bg-rose-500/[0.05]",
                    )}
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-xs font-semibold text-white">
                        AI Summary
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase",
                          aiAnalysis.healthStatus === "healthy"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : aiAnalysis.healthStatus === "warning"
                              ? "bg-amber-500/15 text-amber-400"
                              : "bg-rose-500/15 text-rose-400",
                        )}
                      >
                        {aiAnalysis.healthStatus}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-zinc-300">
                      {aiAnalysis.summary}
                    </p>
                    {aiAnalysis.rootCause && (
                      <p className="mt-2 rounded bg-black/25 px-2.5 py-1.5 text-xs text-rose-300">
                        <strong>Root cause:</strong> {aiAnalysis.rootCause}
                      </p>
                    )}
                  </div>

                  {/* Suggested Fixes */}
                  {aiAnalysis.suggestedFixes.length > 0 && (
                    <div className="rounded-lg border border-white/[0.07] bg-[#0b0e14] p-3.5">
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
                        <Lightbulb className="h-3.5 w-3.5" />
                        Suggested Fixes & Next Steps
                      </div>
                      <ul className="space-y-1.5 text-xs text-zinc-300">
                        {aiAnalysis.suggestedFixes.map((fix, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                            <span>{fix}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Performance & Security Grid */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    {aiAnalysis.securityNotes.length > 0 && (
                      <div className="rounded-lg border border-white/[0.07] bg-[#0b0e14] p-3">
                        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                          <ShieldAlert className="h-3.5 w-3.5" />
                          Security Notes
                        </div>
                        <ul className="space-y-1 text-[11px] leading-relaxed text-zinc-400">
                          {aiAnalysis.securityNotes.map((note, i) => (
                            <li key={i}>• {note}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {aiAnalysis.performanceNotes.length > 0 && (
                      <div className="rounded-lg border border-white/[0.07] bg-[#0b0e14] p-3">
                        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                          <Gauge className="h-3.5 w-3.5" />
                          Performance Notes
                        </div>
                        <ul className="space-y-1 text-[11px] leading-relaxed text-zinc-400">
                          {aiAnalysis.performanceNotes.map((note, i) => (
                            <li key={i}>• {note}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ResponseViewer;
