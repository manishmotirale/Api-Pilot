"use client";

import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Check, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface KeyValueItem {
  key: string;
  value: string;
  enabled?: boolean;
}

interface KeyValueFormEditorProps {
  title?: string;
  initialData?: KeyValueItem[];
  onSubmit: (data: KeyValueItem[]) => void;
  placeholder?: {
    key?: string;
    value?: string;
    description?: string;
  };
  presets?: Array<{ key: string; value: string }>;
  className?: string;
}

const makeEmptyRow = (): KeyValueItem => ({
  key: "",
  value: "",
  enabled: true,
});

const KeyValueFormEditor: React.FC<KeyValueFormEditorProps> = ({
  title = "Parameters",
  initialData = [],
  onSubmit,
  placeholder = {
    key: "Key",
    value: "Value",
  },
  presets,
  className,
}) => {
  const [rows, setRows] = useState<KeyValueItem[]>(() =>
    initialData.length > 0
      ? initialData.map((item) => ({
          key: item.key ?? "",
          value: item.value ?? "",
          enabled: item.enabled !== false,
        }))
      : [makeEmptyRow()],
  );

  const onSubmitRef = useRef(onSubmit);
  useEffect(() => {
    onSubmitRef.current = onSubmit;
  }, [onSubmit]);

  const emitChange = (nextRows: KeyValueItem[]) => {
    const cleaned = nextRows.filter(
      (item) => item.key.trim() !== "" || item.value.trim() !== "",
    );
    onSubmitRef.current(cleaned);
  };

  const handleFieldChange = (
    index: number,
    field: "key" | "value",
    val: string,
  ) => {
    const next = rows.map((row, i) =>
      i === index ? { ...row, [field]: val } : row,
    );
    setRows(next);
    emitChange(next);
  };

  const handleToggle = (index: number) => {
    const next = rows.map((row, i) =>
      i === index ? { ...row, enabled: row.enabled === false } : row,
    );
    setRows(next);
    emitChange(next);
  };

  const handleAddRow = (preset?: { key: string; value: string }) => {
    const hasOnlyEmptyRow =
      rows.length === 1 && !rows[0].key.trim() && !rows[0].value.trim();

    const next =
      preset && hasOnlyEmptyRow
        ? [{ key: preset.key, value: preset.value, enabled: true }]
        : [
            ...rows,
            preset
              ? { key: preset.key, value: preset.value, enabled: true }
              : makeEmptyRow(),
          ];
    setRows(next);
    if (preset) {
      emitChange(next);
    }
  };

  const handleRemoveRow = (index: number) => {
    if (rows.length <= 1) {
      const next = [makeEmptyRow()];
      setRows(next);
      emitChange([]);
      return;
    }
    const next = rows.filter((_, i) => i !== index);
    setRows(next);
    emitChange(next);
  };

  return (
    <div className={cn("w-full space-y-2.5", className)}>
      {/* Header toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            {title}
          </h3>
          {presets && presets.length > 0 && (
            <div className="hidden items-center gap-1 sm:flex">
              {presets.map((preset) => (
                <button
                  key={`${preset.key}-${preset.value}`}
                  type="button"
                  onClick={() => handleAddRow(preset)}
                  className="rounded-md border border-white/[0.06] bg-white/[0.02] px-2 py-0.5 text-[10px] text-zinc-400 transition-colors hover:border-indigo-500/30 hover:bg-indigo-500/10 hover:text-indigo-300"
                >
                  + {preset.key}
                </button>
              ))}
            </div>
          )}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => handleAddRow()}
          className="h-7 gap-1 px-2 text-xs text-zinc-400 hover:bg-white/[0.06] hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Row
        </Button>
      </div>

      {/* Table container */}
      <div className="overflow-hidden rounded-lg border border-white/[0.07] bg-[#0b0e14]">
        {/* Table head */}
        <div className="grid grid-cols-[36px_1fr_1fr_36px] border-b border-white/[0.06] bg-white/[0.02] text-[11px] font-medium text-zinc-500">
          <div className="flex items-center justify-center border-r border-white/[0.06] py-1.5" />
          <div className="border-r border-white/[0.06] px-3 py-1.5">Key</div>
          <div className="border-r border-white/[0.06] px-3 py-1.5">Value</div>
          <div className="py-1.5" />
        </div>

        {/* Rows */}
        <div className="divide-y divide-white/[0.05]">
          {rows.map((row, index) => {
            const isEnabled = row.enabled !== false;

            return (
              <div
                key={index}
                className={cn(
                  "grid grid-cols-[36px_1fr_1fr_36px] items-center transition-colors hover:bg-white/[0.015]",
                  !isEnabled && "opacity-45",
                )}
              >
                {/* Toggle */}
                <div className="flex h-9 items-center justify-center border-r border-white/[0.05]">
                  <button
                    type="button"
                    onClick={() => handleToggle(index)}
                    aria-label={isEnabled ? "Disable row" : "Enable row"}
                    className={cn(
                      "flex h-4 w-4 items-center justify-center rounded border transition-colors",
                      isEnabled
                        ? "border-indigo-500 bg-indigo-500 text-white"
                        : "border-zinc-700 bg-transparent text-transparent hover:border-zinc-500",
                    )}
                  >
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  </button>
                </div>

                {/* Key */}
                <div className="border-r border-white/[0.05]">
                  <input
                    type="text"
                    value={row.key}
                    onChange={(e) =>
                      handleFieldChange(index, "key", e.target.value)
                    }
                    placeholder={placeholder.key}
                    disabled={!isEnabled}
                    className="h-9 w-full bg-transparent px-3 font-mono text-xs text-zinc-200 outline-none placeholder:text-zinc-600 focus:bg-white/[0.02]"
                  />
                </div>

                {/* Value */}
                <div className="border-r border-white/[0.05]">
                  <input
                    type="text"
                    value={row.value}
                    onChange={(e) =>
                      handleFieldChange(index, "value", e.target.value)
                    }
                    placeholder={placeholder.value}
                    disabled={!isEnabled}
                    className="h-9 w-full bg-transparent px-3 font-mono text-xs text-zinc-200 outline-none placeholder:text-zinc-600 focus:bg-white/[0.02]"
                  />
                </div>

                {/* Delete */}
                <div className="flex h-9 items-center justify-center">
                  <button
                    type="button"
                    onClick={() => handleRemoveRow(index)}
                    title={rows.length <= 1 ? "Clear row" : "Remove row"}
                    className="flex h-6 w-6 items-center justify-center rounded text-zinc-600 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default KeyValueFormEditor;
