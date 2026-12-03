"use client";

import React, { useState } from "react";
import {
  Braces,
  Check,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useCreateEnvironment,
  useDeleteEnvironment,
  useEnvironments,
  useUpdateEnvironment,
} from "../hooks/environment";
import { useEnvironmentStore } from "../store/useEnvironmentStore";
import { cn } from "@/lib/utils";

interface EnvironmentsPanelProps {
  workspaceId: string;
}

interface EnvRow {
  key: string;
  value: string;
}

function recordToRows(val: unknown): EnvRow[] {
  if (!val || typeof val !== "object" || Array.isArray(val)) {
    return [{ key: "", value: "" }];
  }
  const entries = Object.entries(val as Record<string, unknown>).map(
    ([key, value]) => ({
      key,
      value: value === undefined || value === null ? "" : String(value),
    }),
  );
  return entries.length > 0 ? entries : [{ key: "", value: "" }];
}

function rowsToRecord(rows: EnvRow[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const row of rows) {
    const k = row.key.trim();
    if (k) out[k] = row.value;
  }
  return out;
}

export default function EnvironmentsPanel({
  workspaceId,
}: EnvironmentsPanelProps) {
  const { data: environments, isLoading } = useEnvironments(workspaceId);
  const { mutateAsync: createEnv, isPending: isCreating } =
    useCreateEnvironment(workspaceId);
  const { mutateAsync: updateEnv, isPending: isUpdating } =
    useUpdateEnvironment(workspaceId);
  const { mutateAsync: deleteEnv } = useDeleteEnvironment(workspaceId);

  const { activeEnvironmentId, setActiveEnvironment } = useEnvironmentStore();

  const [newEnvName, setNewEnvName] = useState("");
  const [selectedEnvId, setSelectedEnvId] = useState<string | null>(null);
  const [draftRowsByEnv, setDraftRowsByEnv] = useState<
    Record<string, EnvRow[]>
  >({});

  const selectedForEdit =
    environments?.find((e) => e.id === selectedEnvId) ??
    environments?.find((e) => e.id === activeEnvironmentId) ??
    environments?.[0];

  const editingEnvId = selectedForEdit?.id ?? null;
  const rows = editingEnvId
    ? (draftRowsByEnv[editingEnvId] ?? recordToRows(selectedForEdit?.values))
    : [{ key: "", value: "" }];

  const setRows = (nextRows: EnvRow[]) => {
    if (!editingEnvId) return;
    setDraftRowsByEnv((prev) => ({ ...prev, [editingEnvId]: nextRows }));
  };

  const handleSelectEdit = (envId: string) => {
    const target = environments?.find((e) => e.id === envId);
    if (!target) return;
    setSelectedEnvId(target.id);
    setDraftRowsByEnv((prev) => ({
      ...prev,
      [target.id]: prev[target.id] ?? recordToRows(target.values),
    }));
  };

  const handleToggleActive = (env: {
    id: string;
    name: string;
    values: unknown;
  }) => {
    if (activeEnvironmentId === env.id) {
      setActiveEnvironment(null);
      toast.info("Environment deactivated");
    } else {
      const values = rowsToRecord(recordToRows(env.values));
      setActiveEnvironment({ id: env.id, name: env.name, values });
      toast.success(`Active environment: ${env.name}`);
    }
  };

  const handleCreate = async () => {
    const name = newEnvName.trim();
    if (!name) {
      toast.error("Enter an environment name");
      return;
    }
    try {
      const created = await createEnv({
        name,
        values: { BASE_URL: "https://api.example.com" },
      });
      setNewEnvName("");
      setSelectedEnvId(created.id);
      setDraftRowsByEnv((prev) => ({
        ...prev,
        [created.id]: recordToRows(created.values),
      }));
      setActiveEnvironment({
        id: created.id,
        name: created.name,
        values: { BASE_URL: "https://api.example.com" },
      });
      toast.success(`Environment "${name}" created`);
    } catch {
      toast.error("Failed to create environment");
    }
  };

  const handleSaveVars = async () => {
    if (!editingEnvId) return;
    const record = rowsToRecord(rows);
    try {
      const updated = await updateEnv({ id: editingEnvId, values: record });
      if (activeEnvironmentId === editingEnvId) {
        setActiveEnvironment({
          id: updated.id,
          name: updated.name,
          values: record,
        });
      }
      toast.success("Variables saved");
    } catch {
      toast.error("Failed to save variables");
    }
  };

  const handleDelete = async (id: string, name: string) => {
    try {
      await deleteEnv(id);
      if (activeEnvironmentId === id) setActiveEnvironment(null);
      if (selectedEnvId === id) {
        setSelectedEnvId(null);
      }
      setDraftRowsByEnv((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      toast.success(`Deleted "${name}"`);
    } catch {
      toast.error("Failed to delete environment");
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0b0e14]">
      <div className="shrink-0 border-b border-white/[0.06] px-3.5 py-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-zinc-200">
            Environments
          </span>
          <span className="text-[10px] text-zinc-500">Use {"{{VAR}}"}</span>
        </div>

        {/* Create new environment */}
        <div className="mt-2.5 flex gap-1.5">
          <Input
            value={newEnvName}
            onChange={(e) => setNewEnvName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void handleCreate();
            }}
            placeholder="New env (e.g. Production)"
            className="h-8 flex-1 border-white/[0.08] bg-[#131722] text-xs text-zinc-200 placeholder:text-zinc-600"
          />
          <Button
            type="button"
            size="sm"
            onClick={handleCreate}
            disabled={isCreating || !newEnvName.trim()}
            className="h-8 shrink-0 bg-indigo-600 px-2.5 text-xs text-white hover:bg-indigo-500"
          >
            {isCreating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3 space-y-4">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
          </div>
        ) : !environments || environments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <Braces className="mb-2.5 h-6 w-6 text-zinc-600" />
            <p className="text-xs font-medium text-zinc-400">
              No environments yet
            </p>
            <p className="mt-1 max-w-[200px] text-[11px] text-zinc-600">
              Create an environment to reuse tokens and base URLs via{" "}
              <code className="text-indigo-400">{"{{BASE_URL}}"}</code>.
            </p>
          </div>
        ) : (
          <>
            {/* Environment List */}
            <div className="space-y-1">
              {environments.map((env) => {
                const isActive = activeEnvironmentId === env.id;
                const isEditing = editingEnvId === env.id;

                return (
                  <div
                    key={env.id}
                    onClick={() => handleSelectEdit(env.id)}
                    className={cn(
                      "group flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 transition-colors",
                      isEditing
                        ? "border-indigo-500/30 bg-indigo-500/10"
                        : "border-white/[0.05] bg-white/[0.02] hover:bg-white/[0.04]",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleActive(env);
                        }}
                        title={
                          isActive
                            ? "Active environment (click to deactivate)"
                            : "Set as active environment"
                        }
                        className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                          isActive
                            ? "border-emerald-500 bg-emerald-500 text-zinc-950"
                            : "border-zinc-600 text-transparent hover:border-emerald-400",
                        )}
                      >
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </button>

                      <span className="truncate text-xs font-medium text-zinc-200">
                        {env.name}
                      </span>

                      {isActive && (
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.2 text-[9px] font-semibold uppercase text-emerald-400">
                          Active
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleDelete(env.id, env.name);
                      }}
                      className="rounded p-1 text-zinc-600 opacity-0 transition-all hover:bg-rose-500/10 hover:text-rose-400 group-hover:opacity-100"
                      title="Delete environment"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Variable Editor */}
            {selectedForEdit && (
              <div className="space-y-2.5 rounded-lg border border-white/[0.07] bg-[#0e1118] p-3">
                <div className="flex items-center justify-between">
                  <p className="truncate text-xs font-semibold text-zinc-200">
                    {selectedForEdit.name} Variables
                  </p>
                  <button
                    type="button"
                    onClick={() => setRows([...rows, { key: "", value: "" }])}
                    className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300"
                  >
                    <Plus className="h-3 w-3" />
                    Add
                  </button>
                </div>

                <div className="space-y-1.5">
                  {rows.map((row, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={row.key}
                        onChange={(e) =>
                          setRows(
                            rows.map((r, i) =>
                              i === idx ? { ...r, key: e.target.value } : r,
                            ),
                          )
                        }
                        placeholder="KEY"
                        className="h-7 w-[42%] rounded border border-white/[0.07] bg-[#0b0e14] px-2 font-mono text-[11px] text-zinc-200 outline-none focus:border-indigo-500/50"
                      />
                      <input
                        type="text"
                        value={row.value}
                        onChange={(e) =>
                          setRows(
                            rows.map((r, i) =>
                              i === idx ? { ...r, value: e.target.value } : r,
                            ),
                          )
                        }
                        placeholder="value"
                        className="h-7 flex-1 rounded border border-white/[0.07] bg-[#0b0e14] px-2 font-mono text-[11px] text-zinc-200 outline-none focus:border-indigo-500/50"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setRows(
                            rows.length > 1
                              ? rows.filter((_, i) => i !== idx)
                              : [{ key: "", value: "" }],
                          )
                        }
                        className="p-1 text-zinc-600 hover:text-rose-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>

                <Button
                  type="button"
                  size="sm"
                  onClick={handleSaveVars}
                  disabled={isUpdating}
                  className="h-7 w-full gap-1.5 bg-indigo-600 text-xs text-white hover:bg-indigo-500"
                >
                  {isUpdating ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Save className="h-3 w-3" />
                  )}
                  Save Variables
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
