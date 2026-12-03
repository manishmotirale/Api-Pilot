import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addRequestToCollection,
  clearWorkspaceRequestHistory,
  deleteRequest,
  duplicateRequest,
  getAllRequestFromCollection,
  getWorkspaceCollectionsWithRequests,
  getWorkspaceRequestHistory,
  importCollectionWithRequests,
  renameRequest,
  runDirect,
  saveRequest,
  type Request,
} from "../action";
import { useRequestPlaygroundStore } from "../store/useRequestStore";
import type { ResponseData } from "../components/response-viewer";
import { entriesToRecord } from "../utils/method-styles";
import { applyAuthToRequest } from "../utils/code-generator";
import {
  interpolateRecord,
  interpolateVariables,
  useEnvironmentStore,
} from "@/modules/environments/store/useEnvironmentStore";
import { REST_METHOD } from "../../../../prisma/generated/enums";

export function useAddRequestToCollection(collectionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (value: Request) => {
      return addRequestToCollection(collectionId, value);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["requests", collectionId] });
      queryClient.invalidateQueries({ queryKey: ["workspace-collections-full"] });
    },
  });
}

export function useGetAllRequestsFromCollection(collectionId: string) {
  return useQuery({
    queryKey: ["requests", collectionId],
    queryFn: async () => getAllRequestFromCollection(collectionId),
    enabled: !!collectionId,
  });
}

export function useWorkspaceCollectionsWithRequests(
  workspaceId: string | undefined,
) {
  return useQuery({
    queryKey: ["workspace-collections-full", workspaceId],
    queryFn: async () => {
      if (!workspaceId) return [];
      return getWorkspaceCollectionsWithRequests(workspaceId);
    },
    enabled: !!workspaceId,
  });
}

export function useWorkspaceRequestHistory(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ["workspace-history", workspaceId],
    queryFn: async () => {
      if (!workspaceId) return [];
      return getWorkspaceRequestHistory(workspaceId);
    },
    enabled: !!workspaceId,
  });
}

export function useClearWorkspaceHistory(workspaceId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!workspaceId) return { success: true };
      return clearWorkspaceRequestHistory(workspaceId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["workspace-history", workspaceId],
      });
    },
  });
}

export function useSaveRequest(id?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (value: Request & { id?: string }) => {
      const targetId = value.id || id;
      if (!targetId) throw new Error("Request ID is required to save");
      return saveRequest(targetId, value);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["requests"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-collections-full"] });
    },
  });
}

export function useDeleteRequest(collectionId?: string) {
  const queryClient = useQueryClient();
  const removeRequestTabByRequestId = useRequestPlaygroundStore(
    (s) => s.removeRequestTabByRequestId,
  );

  return useMutation({
    mutationFn: async (id: string) => deleteRequest(id),
    onSuccess: (_data, deletedId) => {
      removeRequestTabByRequestId(deletedId);
      if (collectionId) {
        queryClient.invalidateQueries({ queryKey: ["requests", collectionId] });
      } else {
        queryClient.invalidateQueries({ queryKey: ["requests"] });
      }
      queryClient.invalidateQueries({ queryKey: ["workspace-collections-full"] });
    },
  });
}

export function useRenameRequest(collectionId?: string) {
  const queryClient = useQueryClient();
  const syncRenamedRequest = useRequestPlaygroundStore(
    (s) => s.syncRenamedRequest,
  );

  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) =>
      renameRequest(id, name),
    onSuccess: (_data, vars) => {
      syncRenamedRequest(vars.id, vars.name);
      if (collectionId) {
        queryClient.invalidateQueries({ queryKey: ["requests", collectionId] });
      } else {
        queryClient.invalidateQueries({ queryKey: ["requests"] });
      }
      queryClient.invalidateQueries({ queryKey: ["workspace-collections-full"] });
    },
  });
}

export function useDuplicateRequest(collectionId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => duplicateRequest(id),
    onSuccess: () => {
      if (collectionId) {
        queryClient.invalidateQueries({ queryKey: ["requests", collectionId] });
      } else {
        queryClient.invalidateQueries({ queryKey: ["requests"] });
      }
      queryClient.invalidateQueries({ queryKey: ["workspace-collections-full"] });
    },
  });
}

export function useImportCollection(workspaceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      name: string;
      requests: Array<{
        name: string;
        method: REST_METHOD;
        url: string;
        headers?: string;
        parameters?: string;
        body?: string;
      }>;
    }) => importCollectionWithRequests(workspaceId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["collections", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["workspace-collections-full"] });
    },
  });
}

export function useRunRequest(requestId?: string) {
  const queryClient = useQueryClient();
  const { setTabResponse, setTabRunning, addLocalHistory } =
    useRequestPlaygroundStore();

  return useMutation({
    mutationFn: async (overrideTabId?: string) => {
      const store = useRequestPlaygroundStore.getState();
      const targetTabId = overrideTabId || store.activeTabId;
      const activeTab = store.tabs.find((tab) => tab.id === targetTabId);

      if (!activeTab) {
        throw new Error("No active request tab found");
      }

      const envVars = useEnvironmentStore.getState().activeVariables;

      const rawHeaders = entriesToRecord(activeTab.headers);
      const rawParams = entriesToRecord(activeTab.parameters);

      const resolvedHeaders = interpolateRecord(rawHeaders, envVars) || {};
      const resolvedParams = interpolateRecord(rawParams, envVars) || {};

      applyAuthToRequest(activeTab.auth, resolvedHeaders, resolvedParams, envVars);

      const resolvedUrl = interpolateVariables(activeTab.url || "", envVars);
      const resolvedBody = activeTab.body
        ? interpolateVariables(activeTab.body, envVars)
        : undefined;

      if (
        resolvedBody?.trim() &&
        activeTab.bodyContentType === "text/plain" &&
        !Object.keys(resolvedHeaders).some(
          (k) => k.toLowerCase() === "content-type",
        )
      ) {
        resolvedHeaders["Content-Type"] = "text/plain";
      }

      setTabRunning(activeTab.id, true);

      try {
        const response = await runDirect({
          id: activeTab.requestId || requestId || `temp-${Date.now()}`,
          method: activeTab.method,
          url: resolvedUrl,
          headers: resolvedHeaders,
          parameters: resolvedParams,
          body: resolvedBody,
        });

        setTabResponse(activeTab.id, response as ResponseData);

        addLocalHistory({
          requestId: activeTab.requestId,
          name: activeTab.title || resolvedUrl,
          method: activeTab.method,
          url: resolvedUrl,
          headers: activeTab.headers,
          parameters: activeTab.parameters,
          body: activeTab.body,
          status: response.result?.status ?? 0,
          statusText:
            response.result?.statusText ||
            (response.result?.error ? "Error" : "OK"),
          duration: response.result?.duration ?? 0,
        });

        return response;
      } finally {
        setTabRunning(activeTab.id, false);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["requests"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-history"] });
    },
  });
}
