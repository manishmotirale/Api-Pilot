import {
  AnalyzeResponseParams,
  BuildRequestParams,
  BuiltRequestResponse,
  GeneratedTestsResponse,
  GenerateTestsParams,
  JsonBodyGenerationParams,
  JsonBodyResponse,
  RequestSuggestionParams,
  RequestSuggestionResponse,
  ResponseAnalysisResult,
} from "../types";

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.error || `HTTP ${response.status}: ${response.statusText}`,
    );
  }

  return response.json();
}

export function suggestRequestName(
  params: RequestSuggestionParams,
): Promise<RequestSuggestionResponse> {
  return postJson("/api/ai/suggest-name", params);
}

export function generateJsonBody(
  params: JsonBodyGenerationParams,
): Promise<JsonBodyResponse> {
  return postJson("/api/ai/generate-json", params);
}

export function buildRequestWithAi(
  params: BuildRequestParams,
): Promise<BuiltRequestResponse> {
  return postJson("/api/ai/build-request", params);
}

export function analyzeResponseWithAi(
  params: AnalyzeResponseParams,
): Promise<ResponseAnalysisResult> {
  return postJson("/api/ai/analyze-response", params);
}

export function generateTestsWithAi(
  params: GenerateTestsParams,
): Promise<GeneratedTestsResponse> {
  return postJson("/api/ai/generate-tests", params);
}
