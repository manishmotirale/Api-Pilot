"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  generateWorkspaceInvite,
  acceptWorkspaceInvite,
  getAllWorkspaceMembers,
} from "@/modules/invites/actions";

export const useGenerateWorkspaceInvite = (workspaceId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => generateWorkspaceInvite(workspaceId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["workspace-invites", workspaceId],
      });
    },
  });
};

export const useAcceptWorkspaceInvite = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (token: string) => acceptWorkspaceInvite(token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },
  });
};

export const useWorkspaceMembers = (workspaceId: string | undefined) => {
  return useQuery({
    queryKey: ["workspace-members", workspaceId],
    queryFn: async () => {
      if (!workspaceId) return [];
      return getAllWorkspaceMembers(workspaceId);
    },
    enabled: !!workspaceId,
  });
};

// Backwards-compatible alias
export const useGetWorkspaceMemebers = useWorkspaceMembers;
