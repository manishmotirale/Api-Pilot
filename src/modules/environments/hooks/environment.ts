import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createEnvironment,
  deleteEnvironment,
  getEnvironments,
  updateEnvironment,
} from "../actions";

export function useEnvironments(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ["environments", workspaceId],
    queryFn: async () => {
      if (!workspaceId) return [];
      return getEnvironments(workspaceId);
    },
    enabled: !!workspaceId,
  });
}

export function useCreateEnvironment(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      name,
      values,
    }: {
      name: string;
      values?: Record<string, string>;
    }) => createEnvironment(workspaceId, name, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["environments", workspaceId] });
    },
  });
}

export function useUpdateEnvironment(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      name,
      values,
    }: {
      id: string;
      name?: string;
      values?: Record<string, string>;
    }) => updateEnvironment(id, { name, values }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["environments", workspaceId] });
    },
  });
}

export function useDeleteEnvironment(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteEnvironment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["environments", workspaceId] });
    },
  });
}
