"use client";

import Modal from "@/components/ui/modal";
import { useCreateWorkspace } from "@/modules/workspace/hooks/workspace";
import { useWorkspaceStore } from "../store";
import React, { useState } from "react";
import { toast } from "sonner";

const CreateWorkspace = ({
  isModalOpen,
  setIsModalOpen,
}: {
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
}) => {
  const [name, setName] = useState("");
  const { mutateAsync, isPending } = useCreateWorkspace();
  const { setSelectedWorkspace } = useWorkspaceStore();

  const handleSubmit = async () => {
    const workspaceName = name.trim();

    if (!workspaceName) {
      toast.error("Workspace name is required");
      return;
    }

    if (workspaceName.length < 3) {
      toast.error("Workspace name must be at least 3 characters");
      return;
    }

    try {
      const created = await mutateAsync(workspaceName);
      setSelectedWorkspace({ id: created.id, name: created.name });

      toast.success("Workspace created", {
        description: `Switched to "${created.name}"`,
      });

      setName("");
      setIsModalOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to create workspace",
      );
    }
  };

  const handleClose = () => {
    if (isPending) return;
    setName("");
    setIsModalOpen(false);
  };

  return (
    <Modal
      title="Create Workspace"
      description="Organize your API collections, environments, and collaborators."
      isOpen={isModalOpen}
      onClose={handleClose}
      onSubmit={handleSubmit}
      submitText={isPending ? "Creating..." : "Create Workspace"}
      submitDisabled={isPending || name.trim().length < 3}
      submitVariant="default"
    >
      <div className="space-y-2">
        <label
          htmlFor="workspace-name"
          className="text-xs font-medium text-zinc-300"
        >
          Workspace Name
        </label>

        <input
          id="workspace-name"
          type="text"
          placeholder="e.g. Payments API"
          value={name}
          disabled={isPending}
          autoFocus
          maxLength={50}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !isPending) {
              void handleSubmit();
            }
          }}
          className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#131722] px-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-50"
        />

        <div className="flex justify-between text-[11px] text-zinc-500">
          <span>Minimum 3 characters</span>
          <span>{name.length}/50</span>
        </div>
      </div>
    </Modal>
  );
};

export default CreateWorkspace;
