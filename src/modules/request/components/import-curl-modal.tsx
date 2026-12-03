"use client";

import React, { useMemo, useState } from "react";
import Modal from "@/components/ui/modal";
import { AlertCircle, CheckCircle2, Terminal } from "lucide-react";
import { toast } from "sonner";
import { parseCurlCommand } from "../utils/curl-parser";
import { useRequestPlaygroundStore } from "../store/useRequestStore";
import { getMethodStyle } from "../utils/method-styles";
import { cn } from "@/lib/utils";

export default function ImportCurlModal() {
  const { importCurlOpen, setImportCurlOpen, addTab } =
    useRequestPlaygroundStore();
  const [curlInput, setCurlInput] = useState("");

  const preview = useMemo(() => {
    if (!curlInput.trim()) return { parsed: null, error: null };
    try {
      return { parsed: parseCurlCommand(curlInput), error: null };
    } catch (err) {
      return {
        parsed: null,
        error: err instanceof Error ? err.message : "Invalid cURL command",
      };
    }
  }, [curlInput]);

  const handleImport = () => {
    if (!preview.parsed) {
      toast.error(preview.error || "Paste a valid cURL command first");
      return;
    }

    const req = preview.parsed;
    addTab({
      title: req.name,
      method: req.method,
      url: req.url,
      headers: JSON.stringify(req.headers),
      parameters: JSON.stringify(req.parameters),
      body: req.body,
      bodyContentType: req.bodyContentType,
      auth: req.auth,
      unsavedChanges: true,
    });

    toast.success("cURL imported into new tab");
    setCurlInput("");
    setImportCurlOpen(false);
  };

  return (
    <Modal
      title="Import cURL Command"
      description="Paste any cURL command from DevTools or API docs to build an instant request."
      isOpen={importCurlOpen}
      onClose={() => setImportCurlOpen(false)}
      onSubmit={handleImport}
      submitText="Import to New Tab"
      submitDisabled={!preview.parsed}
      size="sm:max-w-xl"
    >
      <div className="space-y-3.5">
        <div className="relative">
          <textarea
            rows={7}
            value={curlInput}
            onChange={(e) => setCurlInput(e.target.value)}
            placeholder={`curl -X POST 'https://api.example.com/v1/users?active=true' \\\n  -H 'Authorization: Bearer my-token' \\\n  -H 'Content-Type: application/json' \\\n  -d '{"name": "Ada Lovelace"}'`}
            autoFocus
            className="w-full rounded-lg border border-white/[0.08] bg-[#0b0e14] p-3 font-mono text-xs leading-relaxed text-zinc-200 outline-none placeholder:text-zinc-600 focus:border-indigo-500/50"
          />
        </div>

        {/* Live Parse Preview */}
        {preview.error && (
          <div className="flex items-center gap-2 rounded-lg border border-rose-500/20 bg-rose-500/[0.06] px-3 py-2 text-xs text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{preview.error}</span>
          </div>
        )}

        {preview.parsed && (
          <div className="space-y-2 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.04] p-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-[11px] font-semibold text-emerald-300">
                Ready to import
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold",
                  getMethodStyle(preview.parsed.method).text,
                  getMethodStyle(preview.parsed.method).bg,
                  getMethodStyle(preview.parsed.method).border,
                )}
              >
                {preview.parsed.method}
              </span>
              <span className="truncate font-mono text-xs text-zinc-200">
                {preview.parsed.url}
              </span>
            </div>

            <div className="flex flex-wrap gap-2 text-[11px] text-zinc-400">
              <span>{preview.parsed.parameters.length} params</span>
              <span>·</span>
              <span>{preview.parsed.headers.length} headers</span>
              {preview.parsed.auth.type !== "none" && (
                <>
                  <span>·</span>
                  <span className="text-indigo-300">
                    Auth: {preview.parsed.auth.type}
                  </span>
                </>
              )}
              {preview.parsed.body && (
                <>
                  <span>·</span>
                  <span className="text-emerald-300">Body detected</span>
                </>
              )}
            </div>
          </div>
        )}

        {!curlInput.trim() && (
          <div className="flex items-center gap-2 text-[11px] text-zinc-500">
            <Terminal className="h-3.5 w-3.5 text-zinc-600" />
            <span>
              Tip: You can also paste a cURL command directly into the URL bar!
            </span>
          </div>
        )}
      </div>
    </Modal>
  );
}
