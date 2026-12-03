"use client";

import { useEffect } from "react";
import { useWorkspaceStore } from "@/modules/layout/store";

interface WorkspaceInitializerProps {
  initialWorkspace: {
    id: string;
    name: string;
  };
}

export function WorkspaceInitializer({
  initialWorkspace,
}: WorkspaceInitializerProps) {
  const { selectedWorkspace, setSelectedWorkspace } = useWorkspaceStore();

  useEffect(() => {
    if (!selectedWorkspace) {
      setSelectedWorkspace(initialWorkspace);
    }
  }, [initialWorkspace, selectedWorkspace, setSelectedWorkspace]);

  return null;
}
