"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Loader2,
  Plus,
  Sparkles,
  Terminal,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useBuildRequestWithAi } from "../hooks/ai-suggestion";
import type { BuiltRequestResponse } from "../types";
import { useRequestPlaygroundStore } from "@/modules/request/store/useRequestStore";
import { getMethodStyle } from "@/modules/request/utils/method-styles";
import { cn } from "@/lib/utils";

interface AiCopilotPanelProps {
  workspaceName: string;
}

const EXAMPLE_PROMPTS = [
  "GET top 5 GitHub repositories for vercel sorted by updated",
  "GET current weather in San Francisco from Open-Meteo API",
  "POST create a new blog post on jsonplaceholder with title and body",
  "POST Stripe create customer request with Bearer auth and email",
];

export default function AiCopilotPanel({ workspaceName }: AiCopilotPanelProps) {
  const [prompt, setPrompt] = useState("");
  const [generated, setGenerated] = useState<BuiltRequestResponse | null>(null);

  const { mutateAsync: buildRequest, isPending } = useBuildRequestWithAi();
  const { tabs, activeTabId, updateTab, addTab, setImportCurlOpen } =
    useRequestPlaygroundStore();

  const activeTab = tabs.find((t) => t.id === activeTabId);

  const handleGenerate = async (customPrompt?: string) => {
    const text = (customPrompt ?? prompt).trim();
    if (!text) {
      toast.error("Describe the API request you want to build");
      return;
    }

    try {
      const result = await buildRequest({
        prompt: text,
        workspaceName,
      });
      setGenerated(result);
    } catch {
      // handled by mutation onError
    }
  };

  const applyToActiveTab = () => {
    if (!generated) return;
    if (!activeTab) {
      openInNewTab();
      return;
    }

    updateTab(activeTab.id, {
      title: generated.name,
      method: generated.method,
      url: generated.url,
      headers: JSON.stringify(generated.headers || []),
      parameters: JSON.stringify(generated.parameters || []),
      body: generated.body || "",
      auth: generated.auth || { type: "none" },
    });

    toast.success(`Applied "${generated.name}" to active tab`);
  };

  const openInNewTab = () => {
    if (!generated) return;
    addTab({
      title: generated.name,
      method: generated.method,
      url: generated.url,
      headers: JSON.stringify(generated.headers || []),
      parameters: JSON.stringify(generated.parameters || []),
      body: generated.body || "",
      auth: generated.auth || { type: "none" },
      unsavedChanges: true,
    });
    toast.success(`Opened "${generated.name}" in new tab`);
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0b0e14]">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-white/[0.06] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
          <span className="text-xs font-semibold text-zinc-100">
            AI Copilot
          </span>
        </div>
        <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-indigo-300">
          Beta
        </span>
      </div>

      {/* Content */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3.5">
        {/* Prompt Input */}
        <div className="space-y-2 rounded-xl border border-white/[0.07] bg-[#0e1118] p-3">
          <label className="text-[11px] font-medium text-zinc-300">
            Build HTTP Request from Prompt
          </label>
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !isPending) {
                e.preventDefault();
                void handleGenerate();
              }
            }}
            placeholder="Describe any API call... e.g. POST to create a user with Bearer auth and JSON profile"
            className="w-full resize-none rounded-lg border border-white/[0.08] bg-[#0b0e14] p-2.5 text-xs leading-relaxed text-zinc-200 outline-none placeholder:text-zinc-600 focus:border-indigo-500/50"
          />

          <Button
            type="button"
            size="sm"
            onClick={() => void handleGenerate()}
            disabled={isPending || !prompt.trim()}
            className="h-8 w-full gap-1.5 bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            {isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Building request...
              </>
            ) : (
              <>
                <Wand2 className="h-3.5 w-3.5" />
                Generate Request
              </>
            )}
          </Button>
        </div>

        {/* Generated Preview Card */}
        {generated && (
          <div className="space-y-3 rounded-xl border border-indigo-500/30 bg-indigo-500/[0.05] p-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold",
                    getMethodStyle(generated.method).text,
                    getMethodStyle(generated.method).bg,
                    getMethodStyle(generated.method).border,
                  )}
                >
                  {generated.method}
                </span>
                <span className="truncate text-xs font-semibold text-white">
                  {generated.name}
                </span>
              </div>

              <p className="break-all font-mono text-[11px] text-zinc-300">
                {generated.url}
              </p>

              <p className="text-[11px] leading-relaxed text-zinc-400">
                {generated.explanation}
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[10px] text-zinc-400">
              <span className="rounded bg-white/[0.05] px-1.5 py-0.5">
                {generated.parameters?.length || 0} params
              </span>
              <span className="rounded bg-white/[0.05] px-1.5 py-0.5">
                {generated.headers?.length || 0} headers
              </span>
              {generated.auth && generated.auth.type !== "none" && (
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">
                  Auth: {generated.auth.type}
                </span>
              )}
              {generated.body && (
                <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-indigo-300">
                  JSON Body
                </span>
              )}
            </div>

            <div className="flex gap-1.5">
              <Button
                type="button"
                size="sm"
                onClick={applyToActiveTab}
                className="h-7 flex-1 gap-1 bg-indigo-600 text-[11px] text-white hover:bg-indigo-500"
              >
                <ArrowRight className="h-3 w-3" />
                Apply Here
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={openInNewTab}
                className="h-7 flex-1 gap-1 border-white/[0.1] bg-[#0b0e14] text-[11px] text-zinc-200 hover:bg-white/[0.06]"
              >
                <Plus className="h-3 w-3" />
                New Tab
              </Button>
            </div>
          </div>
        )}

        {/* Starter Prompts */}
        <div className="space-y-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Try an example
          </p>
          <div className="space-y-1.5">
            {EXAMPLE_PROMPTS.map((example) => (
              <button
                key={example}
                type="button"
                disabled={isPending}
                onClick={() => {
                  setPrompt(example);
                  void handleGenerate(example);
                }}
                className="flex w-full items-start gap-2 rounded-lg border border-white/[0.05] bg-white/[0.02] p-2 text-left text-[11px] leading-snug text-zinc-400 transition-colors hover:border-indigo-500/30 hover:bg-indigo-500/[0.06] hover:text-zinc-200"
              >
                <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-indigo-400" />
                <span>{example}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Quick cURL tool */}
        <div className="rounded-xl border border-white/[0.06] bg-[#0e1118] p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-zinc-200">
                Have a cURL snippet?
              </p>
              <p className="text-[11px] text-zinc-500">
                Paste from Chrome DevTools or docs
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setImportCurlOpen(true)}
              className="h-7 shrink-0 gap-1 border-white/[0.08] bg-[#131722] text-[11px] text-zinc-200 hover:bg-white/[0.06]"
            >
              <Terminal className="h-3 w-3 text-indigo-400" />
              Import
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
