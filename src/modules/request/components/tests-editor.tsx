"use client";

import React from "react";
import { nanoid } from "nanoid";
import { Check, Loader2, Plus, Sparkles, TestTube, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AssertionOperator,
  AssertionTarget,
  RequestAssertion,
} from "../utils/assertions";
import { RequestTab, useRequestPlaygroundStore } from "../store/useRequestStore";
import { useGenerateTestsWithAi } from "@/modules/ai/hooks/ai-suggestion";
import { cn } from "@/lib/utils";

interface TestsEditorProps {
  tab: RequestTab;
  onChange: (assertions: RequestAssertion[]) => void;
}

const TARGET_OPTIONS: { value: AssertionTarget; label: string }[] = [
  { value: "status", label: "Status Code" },
  { value: "duration", label: "Latency (ms)" },
  { value: "header", label: "Header" },
  { value: "jsonpath", label: "JSON Path" },
  { value: "body", label: "Response Body" },
];

const OPERATOR_OPTIONS: { value: AssertionOperator; label: string }[] = [
  { value: "equals", label: "equals" },
  { value: "not_equals", label: "not equals" },
  { value: "contains", label: "contains" },
  { value: "exists", label: "exists" },
  { value: "not_empty", label: "not empty" },
  { value: "is_array", label: "is array" },
  { value: "less_than", label: "< less than" },
  { value: "greater_than", label: "> greater than" },
];

const NO_EXPECTED_OPS = new Set<AssertionOperator>([
  "exists",
  "not_empty",
  "is_array",
]);

export default function TestsEditor({ tab, onChange }: TestsEditorProps) {
  const assertions = tab.assertions || [];
  const tabResponse = useRequestPlaygroundStore(
    (s) => s.responsesByTab[tab.id],
  );
  const { mutateAsync: generateTests, isPending } = useGenerateTestsWithAi();

  const addAssertion = (preset?: Partial<RequestAssertion>) => {
    const next: RequestAssertion = {
      id: nanoid(),
      enabled: true,
      target: preset?.target || "status",
      property: preset?.property || "",
      operator: preset?.operator || "equals",
      expected: preset?.expected ?? "200",
    };
    onChange([...assertions, next]);
  };

  const updateAssertion = (id: string, patch: Partial<RequestAssertion>) => {
    onChange(assertions.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const removeAssertion = (id: string) => {
    onChange(assertions.filter((a) => a.id !== id));
  };

  const handleAiGenerate = async () => {
    if (!tab.url?.trim()) {
      toast.error("Enter a request URL first");
      return;
    }

    const rawBody =
      tabResponse?.result?.rawBody ??
      (typeof tabResponse?.result?.data === "string"
        ? tabResponse.result.data
        : tabResponse?.result?.data
          ? JSON.stringify(tabResponse.result.data)
          : undefined);

    try {
      const res = await generateTests({
        method: tab.method,
        url: tab.url,
        status: tabResponse?.result?.status,
        headers: tabResponse?.result?.headers,
        responseBody: rawBody,
      });

      const generated: RequestAssertion[] = res.assertions.map((a) => ({
        id: nanoid(),
        enabled: true,
        target: a.target,
        property: a.property || "",
        operator: a.operator,
        expected: a.expected || "",
      }));

      onChange([...assertions, ...generated]);
      toast.success(`Added ${generated.length} AI-generated assertions`);
    } catch {
      // handled by mutation onError
    }
  };

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            Assertions
          </h3>
          <div className="hidden items-center gap-1 sm:flex">
            <button
              type="button"
              onClick={() =>
                addAssertion({ target: "status", operator: "equals", expected: "200" })
              }
              className="rounded-md border border-white/[0.06] bg-white/[0.02] px-2 py-0.5 text-[10px] text-zinc-400 transition-colors hover:border-indigo-500/30 hover:bg-indigo-500/10 hover:text-indigo-300"
            >
              + Status 200
            </button>
            <button
              type="button"
              onClick={() =>
                addAssertion({ target: "duration", operator: "less_than", expected: "1000" })
              }
              className="rounded-md border border-white/[0.06] bg-white/[0.02] px-2 py-0.5 text-[10px] text-zinc-400 transition-colors hover:border-indigo-500/30 hover:bg-indigo-500/10 hover:text-indigo-300"
            >
              + Fast (&lt;1s)
            </button>
            <button
              type="button"
              onClick={() =>
                addAssertion({
                  target: "jsonpath",
                  property: "data",
                  operator: "exists",
                  expected: "",
                })
              }
              className="rounded-md border border-white/[0.06] bg-white/[0.02] px-2 py-0.5 text-[10px] text-zinc-400 transition-colors hover:border-indigo-500/30 hover:bg-indigo-500/10 hover:text-indigo-300"
            >
              + JSON Field
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleAiGenerate}
            disabled={isPending}
            className="h-7 gap-1.5 px-2.5 text-xs text-indigo-300 hover:bg-indigo-500/15 hover:text-indigo-200"
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            AI Suggest Tests
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => addAssertion()}
            className="h-7 gap-1 px-2 text-xs text-zinc-400 hover:bg-white/[0.06] hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Rule
          </Button>
        </div>
      </div>

      {/* Rules list */}
      {assertions.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-white/[0.07] bg-[#0b0e14]/60 py-8 text-center">
          <TestTube className="mb-2 h-5 w-5 text-zinc-600" />
          <p className="text-xs font-medium text-zinc-400">
            No custom assertions yet
          </p>
          <p className="mt-1 max-w-sm text-[11px] text-zinc-600">
            Add rules to validate status codes, response times, headers, or JSON
            paths automatically every time you send this request.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {assertions.map((rule) => {
            const needsProp =
              rule.target === "header" || rule.target === "jsonpath";
            const needsExpected = !NO_EXPECTED_OPS.has(rule.operator);

            return (
              <div
                key={rule.id}
                className={cn(
                  "flex flex-wrap items-center gap-2 rounded-lg border border-white/[0.07] bg-[#0b0e14] p-2 transition-opacity",
                  !rule.enabled && "opacity-45",
                )}
              >
                {/* Enable toggle */}
                <button
                  type="button"
                  onClick={() =>
                    updateAssertion(rule.id, { enabled: !rule.enabled })
                  }
                  className={cn(
                    "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                    rule.enabled
                      ? "border-indigo-500 bg-indigo-500 text-white"
                      : "border-zinc-700 text-transparent",
                  )}
                >
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </button>

                {/* Target */}
                <Select
                  value={rule.target}
                  onValueChange={(val) =>
                    updateAssertion(rule.id, {
                      target: (val as AssertionTarget) || "status",
                    })
                  }
                >
                  <SelectTrigger className="h-7 w-[126px] border-white/[0.08] bg-[#131722] text-xs text-zinc-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-white/[0.08] bg-[#11151f]">
                    {TARGET_OPTIONS.map((opt) => (
                      <SelectItem
                        key={opt.value}
                        value={opt.value}
                        className="text-xs"
                      >
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Property (Header or JSON Path) */}
                {needsProp && (
                  <input
                    type="text"
                    value={rule.property || ""}
                    onChange={(e) =>
                      updateAssertion(rule.id, { property: e.target.value })
                    }
                    placeholder={
                      rule.target === "header"
                        ? "content-type"
                        : "data.user.id or items[0].name"
                    }
                    className="h-7 min-w-[140px] flex-1 rounded-md border border-white/[0.08] bg-[#131722] px-2.5 font-mono text-xs text-zinc-200 outline-none placeholder:text-zinc-600 focus:border-indigo-500/50"
                  />
                )}

                {/* Operator */}
                <Select
                  value={rule.operator}
                  onValueChange={(val) =>
                    updateAssertion(rule.id, {
                      operator: (val as AssertionOperator) || "equals",
                    })
                  }
                >
                  <SelectTrigger className="h-7 w-[116px] border-white/[0.08] bg-[#131722] text-xs text-zinc-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-white/[0.08] bg-[#11151f]">
                    {OPERATOR_OPTIONS.map((opt) => (
                      <SelectItem
                        key={opt.value}
                        value={opt.value}
                        className="text-xs"
                      >
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Expected value */}
                {needsExpected && (
                  <input
                    type="text"
                    value={rule.expected || ""}
                    onChange={(e) =>
                      updateAssertion(rule.id, { expected: e.target.value })
                    }
                    placeholder="Expected value"
                    className="h-7 min-w-[110px] flex-1 rounded-md border border-white/[0.08] bg-[#131722] px-2.5 font-mono text-xs text-zinc-200 outline-none placeholder:text-zinc-600 focus:border-indigo-500/50"
                  />
                )}

                {/* Remove */}
                <button
                  type="button"
                  onClick={() => removeAssertion(rule.id)}
                  className="ml-auto flex h-7 w-7 shrink-0 items-center justify-center rounded text-zinc-600 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                  title="Remove assertion"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
