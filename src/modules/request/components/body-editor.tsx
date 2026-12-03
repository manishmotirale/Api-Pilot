"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlignLeft,
  AlertCircle,
  Check,
  CheckCircle2,
  Code,
  Copy,
  FileText,
  Loader2,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useGenerateJsonBody } from "@/modules/ai/hooks/ai-suggestion";
import { useRequestPlaygroundStore } from "../store/useRequestStore";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[240px] items-center justify-center bg-[#0b0e14] text-xs text-zinc-500">
      Loading editor...
    </div>
  ),
});

interface BodyData {
  contentType: "application/json" | "text/plain";
  body?: string;
}

interface BodyEditorProps {
  initialData?: {
    contentType?: "application/json" | "text/plain";
    body?: string;
  };
  onSubmit: (data: BodyData) => void;
  className?: string;
}

const BodyEditor: React.FC<BodyEditorProps> = ({
  initialData = {
    contentType: "application/json",
    body: "",
  },
  onSubmit,
  className,
}) => {
  const [contentType, setContentType] = useState<"application/json" | "text/plain">(
    initialData.contentType || "application/json",
  );
  const [bodyValue, setBodyValue] = useState(initialData.body || "");
  const [copied, setCopied] = useState(false);
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [prompt, setPrompt] = useState("");

  const { tabs, activeTabId } = useRequestPlaygroundStore();
  const { mutateAsync, isPending } = useGenerateJsonBody();

  const jsonValidation = useMemo(() => {
    if (contentType !== "application/json" || !bodyValue.trim()) {
      return { valid: true, error: null };
    }
    try {
      JSON.parse(bodyValue);
      return { valid: true, error: null };
    } catch (err) {
      return {
        valid: false,
        error: err instanceof Error ? err.message : "Invalid JSON",
      };
    }
  }, [contentType, bodyValue]);

  const syncBody = (
    nextBody: string,
    nextType: "application/json" | "text/plain" = contentType,
  ) => {
    setBodyValue(nextBody);
    onSubmit({ contentType: nextType, body: nextBody });
  };

  const handleContentTypeChange = (value: "application/json" | "text/plain") => {
    setContentType(value);
    onSubmit({ contentType: value, body: bodyValue });
  };

  const handleCopy = async () => {
    if (!bodyValue) {
      toast.info("Nothing to copy");
      return;
    }
    try {
      await navigator.clipboard.writeText(bodyValue);
      setCopied(true);
      toast.success("Request body copied");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Failed to copy body");
    }
  };

  const handleFormat = () => {
    if (contentType !== "application/json" || !bodyValue.trim()) return;
    try {
      const formatted = JSON.stringify(JSON.parse(bodyValue), null, 2);
      syncBody(formatted);
      toast.success("JSON formatted");
    } catch {
      toast.error("Cannot format invalid JSON");
    }
  };

  const handleReset = () => {
    syncBody("");
  };

  const onGenerateBody = async (promptText: string) => {
    if (!promptText.trim()) return;
    try {
      const activeTab = tabs.find((tab) => tab.id === activeTabId);
      const result = await mutateAsync({
        prompt: promptText,
        method: activeTab?.method || "POST",
        endpoint: activeTab?.url || "/",
        context: `Generate a JSON body with the following requirements: ${promptText}`,
      });

      if (result?.jsonBody !== undefined) {
        const formatted =
          typeof result.jsonBody === "string"
            ? result.jsonBody
            : JSON.stringify(result.jsonBody, null, 2);
        syncBody(formatted, "application/json");
        setContentType("application/json");
      }

      setShowGenerateDialog(false);
      setPrompt("");
    } catch (error) {
      console.error("Failed to generate JSON body:", error);
    }
  };

  return (
    <div className={cn("w-full", className)}>
      <div className="overflow-hidden rounded-lg border border-white/[0.07] bg-[#0b0e14]">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] bg-white/[0.02] px-3 py-2">
          <div className="flex items-center gap-2.5">
            <Select
              value={contentType}
              onValueChange={(val) =>
                handleContentTypeChange(
                  (val as "application/json" | "text/plain") || "application/json",
                )
              }
            >
              <SelectTrigger className="h-7 w-[155px] border-white/[0.08] bg-[#131722] text-xs text-zinc-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-white/[0.08] bg-[#11151f]">
                <SelectItem value="application/json" className="text-xs">
                  <div className="flex items-center gap-1.5">
                    <Code className="h-3 w-3 text-indigo-400" />
                    <span>application/json</span>
                  </div>
                </SelectItem>
                <SelectItem value="text/plain" className="text-xs">
                  <div className="flex items-center gap-1.5">
                    <FileText className="h-3 w-3 text-zinc-400" />
                    <span>text/plain</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>

            {contentType === "application/json" && bodyValue.trim().length > 0 && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
                  jsonValidation.valid
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-rose-500/10 text-rose-400",
                )}
                title={jsonValidation.error || "Valid JSON"}
              >
                {jsonValidation.valid ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" />
                    Valid JSON
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-3 w-3" />
                    Invalid JSON
                  </>
                )}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            {contentType === "application/json" && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowGenerateDialog(true)}
                disabled={isPending}
                className="h-7 gap-1.5 px-2 text-xs text-indigo-300 hover:bg-indigo-500/15 hover:text-indigo-200"
                title="Generate JSON with AI"
              >
                {isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                <span>AI Generate</span>
              </Button>
            )}

            {contentType === "application/json" && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleFormat}
                className="h-7 px-2 text-xs text-zinc-400 hover:bg-white/[0.06] hover:text-white"
                title="Beautify JSON"
              >
                <AlignLeft className="h-3.5 w-3.5" />
              </Button>
            )}

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              className="h-7 px-2 text-xs text-zinc-400 hover:bg-white/[0.06] hover:text-white"
              title="Copy body"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="h-7 px-2 text-xs text-zinc-400 hover:bg-rose-500/10 hover:text-rose-400"
              title="Clear body"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Editor */}
        <div className="relative h-[240px]">
          <MonacoEditor
            height="240px"
            value={bodyValue}
            language={contentType === "application/json" ? "json" : "plaintext"}
            theme="vs-dark"
            options={{
              automaticLayout: true,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              fontSize: 13,
              lineHeight: 20,
              fontFamily:
                "var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, Menlo, monospace",
              lineNumbers: "on",
              tabSize: 2,
              wordWrap: "on",
              roundedSelection: false,
              padding: { top: 12, bottom: 12 },
              scrollbar: {
                vertical: "auto",
                horizontal: "auto",
                verticalScrollbarSize: 6,
                horizontalScrollbarSize: 6,
                useShadows: false,
              },
            }}
            onChange={(value) => syncBody(value ?? "")}
          />
        </div>

        {/* Status Footer */}
        <div className="flex items-center justify-between border-t border-white/[0.06] bg-white/[0.015] px-3 py-1.5 text-[11px] text-zinc-500">
          <span>
            {bodyValue ? bodyValue.split("\n").length : 0} lines ·{" "}
            {bodyValue.length} chars
          </span>
          <span className="text-zinc-600">Synced live to request</span>
        </div>
      </div>

      {/* AI Generate Dialog */}
      <Dialog open={showGenerateDialog} onOpenChange={setShowGenerateDialog}>
        <DialogContent className="border border-white/[0.08] bg-[#0e1118] text-zinc-100 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-indigo-400" />
              Generate JSON Body with AI
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              Describe the payload you want and AI will build a realistic JSON body.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2">
            <Label htmlFor="ai-body-prompt" className="text-xs text-zinc-300">
              Prompt
            </Label>
            <Input
              id="ai-body-prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && prompt.trim() && !isPending) {
                  e.preventDefault();
                  onGenerateBody(prompt);
                }
              }}
              className="border-white/[0.08] bg-[#131722] text-sm text-zinc-100 placeholder:text-zinc-500"
              placeholder="e.g., User signup payload with email, password, and profile"
              autoFocus
            />
          </div>

          <DialogFooter className="border-t border-white/[0.06] bg-[#0b0e14]">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowGenerateDialog(false)}
              disabled={isPending}
              className="border-white/[0.08] bg-transparent text-zinc-300 hover:bg-white/[0.06]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => onGenerateBody(prompt)}
              disabled={!prompt.trim() || isPending}
              className="bg-indigo-600 text-white hover:bg-indigo-500"
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Generating...
                </>
              ) : (
                "Generate"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BodyEditor;
