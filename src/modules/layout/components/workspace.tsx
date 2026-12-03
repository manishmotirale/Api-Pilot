"use client";

import { Button } from "@/components/ui/button";
import { FolderKanban, Loader2, Plus } from "lucide-react";
import React, { useEffect, useState } from "react";
import CreateWorkspace from "./create-workspace";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useWorkspaces } from "@/modules/workspace/hooks/workspace";
import { useWorkspaceStore } from "../store";
import { useEnvironmentStore } from "@/modules/environments/store/useEnvironmentStore";

const WorkSpace = () => {
  const { data: workspaces, isLoading } = useWorkspaces();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { selectedWorkspace, setSelectedWorkspace } = useWorkspaceStore();
  const setActiveEnvironment = useEnvironmentStore(
    (s) => s.setActiveEnvironment,
  );

  useEffect(() => {
    if (workspaces && workspaces.length > 0 && !selectedWorkspace) {
      setSelectedWorkspace({ id: workspaces[0].id, name: workspaces[0].name });
    }
  }, [workspaces, selectedWorkspace, setSelectedWorkspace]);

  if (isLoading) {
    return (
      <div className="flex h-8 items-center justify-center px-2">
        <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
      </div>
    );
  }

  if (!workspaces || workspaces.length === 0) {
    return (
      <>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsModalOpen(true)}
          className="h-8 gap-1.5 border-white/[0.08] bg-[#131722] text-xs text-zinc-200 hover:bg-white/[0.06]"
        >
          <Plus className="h-3.5 w-3.5" />
          New Workspace
        </Button>

        <CreateWorkspace
          isModalOpen={isModalOpen}
          setIsModalOpen={setIsModalOpen}
        />
      </>
    );
  }

  return (
    <>
      <Select
        value={selectedWorkspace?.id || ""}
        onValueChange={(id) => {
          const workspace = workspaces.find((ws) => ws.id === id);
          if (workspace) {
            setSelectedWorkspace({ id: workspace.id, name: workspace.name });
            setActiveEnvironment(null);
          }
        }}
      >
        <SelectTrigger className="h-8 min-w-[155px] max-w-[200px] border-white/[0.08] bg-[#131722] px-2.5 text-xs shadow-none transition-colors hover:border-white/[0.15] hover:bg-[#181d2b]">
          <div className="flex min-w-0 items-center gap-2">
            <FolderKanban className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
            <span className="truncate font-medium text-zinc-200">
              {selectedWorkspace?.name || "Select workspace"}
            </span>
          </div>
        </SelectTrigger>

        <SelectContent
          align="end"
          className="w-[230px] border-white/[0.08] bg-[#11151f] p-1"
        >
          <div className="px-2 py-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Workspaces
            </p>
          </div>

          {workspaces.map((ws) => (
            <SelectItem
              key={ws.id}
              value={ws.id}
              className="cursor-pointer rounded-md py-1.5 text-xs text-zinc-200 focus:bg-white/[0.06]"
            >
              <div className="flex min-w-0 items-center gap-2">
                <FolderKanban className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                <span className="truncate font-medium">{ws.name}</span>
              </div>
            </SelectItem>
          ))}

          <Separator className="my-1 bg-white/[0.06]" />

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-indigo-400 transition-colors hover:bg-indigo-500/10 hover:text-indigo-300"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Workspace
          </button>
        </SelectContent>
      </Select>

      <CreateWorkspace
        isModalOpen={isModalOpen}
        setIsModalOpen={setIsModalOpen}
      />
    </>
  );
};

export default WorkSpace;
