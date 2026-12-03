import type {
  AssertionOperator,
  AssertionTarget,
} from "@/modules/request/utils/assertions";
import type { RequestAuth } from "@/modules/request/store/useRequestStore";

// -------------------------Request Name Suggestion-------------------------
export interface RequestSuggestionParams {
  workspaceName: string;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  url?: string;
  description?: string;
}

export interface RequestSuggestion {
  name: string;
  reasoning: string;
  confidence: number;
}

export interface RequestSuggestionResponse {
  suggestions: RequestSuggestion[];
}

// -------------------------JSON Body Generation-------------------------
export interface JsonBodyGenerationParams {
  prompt: string;
  method?: string;
  endpoint?: string;
  context?: string;
  existingSchema?: Record<string, unknown>;
}

export interface JsonBodyResponse {
  jsonBody: Record<string, unknown> | unknown[] | string;
  explanation: string;
  suggestions: string[];
}

// -------------------------AI Request Builder-------------------------
export interface BuildRequestParams {
  prompt: string;
  workspaceName?: string;
}

export interface BuiltRequestResponse {
  name: string;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  url: string;
  headers: Array<{ key: string; value: string; enabled?: boolean }>;
  parameters: Array<{ key: string; value: string; enabled?: boolean }>;
  body: string;
  auth?: RequestAuth;
  explanation: string;
}

// -------------------------AI Response Analyzer-------------------------
export interface AnalyzeResponseParams {
  method: string;
  url: string;
  status?: number;
  statusText?: string;
  duration?: number;
  headers?: Record<string, string>;
  responseBody?: string;
  error?: string;
}

export interface ResponseAnalysisResult {
  summary: string;
  healthStatus: "healthy" | "warning" | "error";
  rootCause?: string;
  securityNotes: string[];
  performanceNotes: string[];
  suggestedFixes: string[];
}

// -------------------------AI Assertion Generator-------------------------
export interface GenerateTestsParams {
  method: string;
  url: string;
  status?: number;
  headers?: Record<string, string>;
  responseBody?: string;
}

export interface GeneratedTestsResponse {
  assertions: Array<{
    target: AssertionTarget;
    property?: string;
    operator: AssertionOperator;
    expected?: string;
  }>;
}
