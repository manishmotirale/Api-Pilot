import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  analyzeResponseWithAi,
  buildRequestWithAi,
  generateJsonBody,
  generateTestsWithAi,
  suggestRequestName,
} from "../services";
import {
  AnalyzeResponseParams,
  BuildRequestParams,
  GenerateTestsParams,
  JsonBodyGenerationParams,
  RequestSuggestionParams,
} from "../types";

export function useSuggestRequestName() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: RequestSuggestionParams) => suggestRequestName(params),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(["request-suggestions", variables], data);
      toast.success(`Generated ${data.suggestions.length} name suggestions`);
    },
    onError: (error) => {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to generate request name suggestions",
      );
    },
  });
}

export function useGenerateJsonBody() {
  return useMutation({
    mutationFn: (params: JsonBodyGenerationParams) => generateJsonBody(params),
    onSuccess: () => {
      toast.success("JSON body generated");
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Failed to generate JSON body",
      );
    },
  });
}

export function useBuildRequestWithAi() {
  return useMutation({
    mutationFn: (params: BuildRequestParams) => buildRequestWithAi(params),
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Failed to build request",
      );
    },
  });
}

export function useAnalyzeResponseWithAi() {
  return useMutation({
    mutationFn: (params: AnalyzeResponseParams) => analyzeResponseWithAi(params),
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Failed to analyze response",
      );
    },
  });
}

export function useGenerateTestsWithAi() {
  return useMutation({
    mutationFn: (params: GenerateTestsParams) => generateTestsWithAi(params),
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Failed to generate assertions",
      );
    },
  });
}
