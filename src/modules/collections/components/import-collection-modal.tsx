"use client";

import React, { useRef, useState } from "react";
import Modal from "@/components/ui/modal";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { useImportCollection } from "@/modules/request/hooks/request";
import { REST_METHOD } from "../../../../prisma/generated/enums";

interface ImportCollectionModalProps {
  workspaceId: string;
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
}

interface ParsedImport {
  name: string;
  requests: Array<{
    name: string;
    method: REST_METHOD;
    url: string;
    headers?: string;
    parameters?: string;
    body?: string;
  }>;
}

function normalizeMethod(raw: unknown): REST_METHOD {
  const upper = String(raw || "GET").toUpperCase();
  if (Object.values(REST_METHOD).includes(upper as REST_METHOD)) {
    return upper as REST_METHOD;
  }
  return REST_METHOD.GET;
}

interface PostmanHeader {
  key?: string;
  value?: string;
  disabled?: boolean;
}

interface PostmanQuery {
  key?: string;
  value?: string;
  disabled?: boolean;
}

interface PostmanItem {
  name?: string;
  item?: PostmanItem[];
  request?: {
    method?: string;
    url?: string | { raw?: string; query?: PostmanQuery[] };
    header?: PostmanHeader[];
    body?: { mode?: string; raw?: string };
  };
}

interface ApiPilotRequestInput {
  name?: string;
  method?: string;
  url?: string;
  headers?: unknown;
  parameters?: unknown;
  body?: unknown;
}

function parsePostmanItems(items: PostmanItem[]): ParsedImport["requests"] {
  const results: ParsedImport["requests"] = [];
  for (const item of items) {
    if (Array.isArray(item.item)) {
      results.push(...parsePostmanItems(item.item));
      continue;
    }
    if (item.request) {
      const req = item.request;
      const urlRaw =
        typeof req.url === "string"
          ? req.url
          : req.url?.raw || "";
      const headers = Array.isArray(req.header)
        ? req.header.map((h: PostmanHeader) => ({
            key: h.key || "",
            value: h.value || "",
            enabled: !h.disabled,
          }))
        : [];
      const params =
        typeof req.url === "object" && Array.isArray(req.url?.query)
          ? req.url.query.map((q: PostmanQuery) => ({
              key: q.key || "",
              value: q.value || "",
              enabled: !q.disabled,
            }))
          : [];
      const body =
        req.body?.mode === "raw" ? String(req.body.raw || "") : "";

      results.push({
        name: item.name || urlRaw || "Imported Request",
        method: normalizeMethod(req.method),
        url: urlRaw,
        headers: JSON.stringify(headers),
        parameters: JSON.stringify(params),
        body,
      });
    }
  }
  return results;
}

function parseCollectionJson(jsonText: string): ParsedImport {
  const parsed = JSON.parse(jsonText) as {
    info?: { name?: string };
    item?: PostmanItem[];
    name?: string;
    requests?: ApiPilotRequestInput[];
  };

  // Postman v2.1 format
  if (parsed?.info && Array.isArray(parsed?.item)) {
    return {
      name: parsed.info.name || "Imported Postman Collection",
      requests: parsePostmanItems(parsed.item),
    };
  }

  // API Pilot format
  if (parsed?.name && Array.isArray(parsed?.requests)) {
    return {
      name: String(parsed.name),
      requests: parsed.requests.map((r: ApiPilotRequestInput) => ({
        name: String(r.name || "Untitled Request"),
        method: normalizeMethod(r.method),
        url: String(r.url || ""),
        headers:
          typeof r.headers === "string"
            ? r.headers
            : JSON.stringify(r.headers || []),
        parameters:
          typeof r.parameters === "string"
            ? r.parameters
            : JSON.stringify(r.parameters || []),
        body:
          typeof r.body === "string"
            ? r.body
            : r.body
              ? JSON.stringify(r.body, null, 2)
              : "",
      })),
    };
  }

  throw new Error(
    "Unsupported JSON format. Provide a Postman v2.1 or API Pilot collection JSON.",
  );
}

export default function ImportCollectionModal({
  workspaceId,
  isModalOpen,
  setIsModalOpen,
}: ImportCollectionModalProps) {
  const [rawJson, setRawJson] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { mutateAsync, isPending } = useImportCollection(workspaceId);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setRawJson(text);
    } catch {
      toast.error("Failed to read file");
    }
  };

  const handleSubmit = async () => {
    if (!rawJson.trim()) {
      toast.error("Please select a file or paste collection JSON");
      return;
    }
    try {
      const parsed = parseCollectionJson(rawJson);
      await mutateAsync(parsed);
      toast.success(`Imported "${parsed.name}"`, {
        description: `${parsed.requests.length} request${parsed.requests.length === 1 ? "" : "s"} added`,
      });
      setRawJson("");
      setIsModalOpen(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to import collection",
      );
    }
  };

  return (
    <Modal
      title="Import Collection"
      description="Import a Postman v2.1 or API Pilot JSON collection."
      isOpen={isModalOpen}
      onClose={() => {
        if (!isPending) setIsModalOpen(false);
      }}
      onSubmit={handleSubmit}
      submitText={isPending ? "Importing..." : "Import Collection"}
      submitDisabled={isPending || !rawJson.trim()}
      size="sm:max-w-lg"
    >
      <div className="space-y-3">
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-white/[0.12] bg-[#0b0e14] px-4 py-4 text-xs text-zinc-400 transition-colors hover:border-indigo-500/40 hover:bg-indigo-500/[0.04] hover:text-zinc-200"
        >
          <Upload className="h-4 w-4 text-indigo-400" />
          <span>Choose a .json collection file</span>
        </button>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-zinc-400">
            Or paste collection JSON
          </label>
          <textarea
            rows={7}
            value={rawJson}
            onChange={(e) => setRawJson(e.target.value)}
            placeholder='{"name": "My API", "requests": [{"name": "Get Users", "method": "GET", "url": "https://api.example.com/users"}]}'
            className="w-full rounded-lg border border-white/[0.08] bg-[#0b0e14] p-3 font-mono text-xs text-zinc-200 outline-none placeholder:text-zinc-600 focus:border-indigo-500/50"
          />
        </div>
      </div>
    </Modal>
  );
}
