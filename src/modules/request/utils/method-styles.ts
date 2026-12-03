export const METHOD_STYLES: Record<
  string,
  { text: string; bg: string; border: string; dot: string }
> = {
  GET: {
    text: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20",
    dot: "bg-emerald-400",
  },
  POST: {
    text: "text-sky-400",
    bg: "bg-sky-500/10",
    border: "border-sky-500/20",
    dot: "bg-sky-400",
  },
  PUT: {
    text: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
    dot: "bg-amber-400",
  },
  PATCH: {
    text: "text-violet-400",
    bg: "bg-violet-500/10",
    border: "border-violet-500/20",
    dot: "bg-violet-400",
  },
  DELETE: {
    text: "text-rose-400",
    bg: "bg-rose-500/10",
    border: "border-rose-500/20",
    dot: "bg-rose-400",
  },
};

export function getMethodStyle(method?: string) {
  return (
    METHOD_STYLES[(method || "GET").toUpperCase()] || {
      text: "text-zinc-400",
      bg: "bg-zinc-500/10",
      border: "border-zinc-500/20",
      dot: "bg-zinc-400",
    }
  );
}

export interface KeyValueEntry {
  key: string;
  value: string;
  enabled?: boolean;
}

export function parseKeyValueEntries(raw?: unknown): KeyValueEntry[] {
  if (!raw) return [];

  let parsed = raw;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return [];
    }
  }

  if (Array.isArray(parsed)) {
    return parsed
      .filter((item): item is Record<string, unknown> => !!item && typeof item === "object")
      .map((item) => ({
        key: String(item.key ?? ""),
        value: String(item.value ?? ""),
        enabled: item.enabled !== false,
      }));
  }

  if (typeof parsed === "object" && parsed !== null) {
    return Object.entries(parsed as Record<string, unknown>).map(([key, value]) => ({
      key,
      value: value === undefined || value === null ? "" : String(value),
      enabled: true,
    }));
  }

  return [];
}

export function entriesToRecord(raw?: unknown): Record<string, string> {
  const entries = parseKeyValueEntries(raw);
  const record: Record<string, string> = {};
  for (const item of entries) {
    if (item.enabled !== false && item.key.trim()) {
      record[item.key.trim()] = item.value;
    }
  }
  return record;
}
