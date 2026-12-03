import { z } from "zod";
import { env } from "./env";

export interface RequestSuggestionParams {
  workspaceName: string;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  url?: string;
  description?: string;
}

export interface JsonBodyGenerationParams {
  prompt: string;
  method?: string;
  endpoint?: string;
  context?: string;
}

export interface BuildRequestParams {
  prompt: string;
  workspaceName?: string;
}

export interface AnalyzeResponseParams {
  method: string;
  url: string;
  status?: number;
  statusText?: string;
  duration?: number;
  headers?: Record<string, string>;
  body?: string;
  error?: string;
}

export interface GenerateTestsParams {
  method: string;
  url: string;
  status?: number;
  headers?: Record<string, string>;
  body?: string;
}

const RequestNameSchema = z.object({
  suggestions: z
    .array(
      z.object({
        name: z.string().min(1),
        reasoning: z.string().min(1),
        confidence: z.number().min(0).max(1).default(0.85),
      }),
    )
    .min(1)
    .max(5),
});

const JsonBodyResponseSchema = z.object({
  jsonBody: z.union([
    z.string(),
    z.record(z.string(), z.any()),
    z.array(z.any()),
  ]),
  explanation: z.string().default("Generated JSON request payload"),
  suggestions: z.array(z.string()).default([]),
});

const BuiltRequestSchema = z.object({
  name: z.string().min(1),
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]).default("GET"),
  url: z.string().min(1),
  headers: z
    .array(
      z.object({
        key: z.string(),
        value: z.string(),
        enabled: z.boolean().optional().default(true),
      }),
    )
    .default([]),
  parameters: z
    .array(
      z.object({
        key: z.string(),
        value: z.string(),
        enabled: z.boolean().optional().default(true),
      }),
    )
    .default([]),
  body: z
    .union([z.string(), z.record(z.string(), z.any()), z.array(z.any()), z.null()])
    .optional(),
  auth: z
    .object({
      type: z.enum(["none", "bearer", "basic", "apikey"]).default("none"),
      token: z.string().optional(),
      username: z.string().optional(),
      password: z.string().optional(),
      apiKeyName: z.string().optional(),
      apiKeyValue: z.string().optional(),
      apiKeyLocation: z.enum(["header", "query"]).optional(),
    })
    .optional(),
  explanation: z.string().default("Generated ready-to-run HTTP request."),
});

const ResponseAnalysisSchema = z.object({
  summary: z.string().min(1),
  healthStatus: z.enum(["healthy", "warning", "error"]).default("healthy"),
  rootCause: z.string().optional(),
  securityNotes: z.array(z.string()).default([]),
  performanceNotes: z.array(z.string()).default([]),
  suggestedFixes: z.array(z.string()).default([]),
});

const GeneratedAssertionsSchema = z.object({
  assertions: z
    .array(
      z.object({
        target: z.enum(["status", "duration", "header", "jsonpath", "body"]),
        property: z.string().optional(),
        operator: z.enum([
          "equals",
          "not_equals",
          "contains",
          "exists",
          "less_than",
          "greater_than",
          "is_array",
          "not_empty",
        ]),
        expected: z.string().optional(),
      }),
    )
    .min(1)
    .max(10),
});

const OPENROUTER_MODELS = [
  env.OPENROUTER_DEFAULT_MODEL || "google/gemini-2.0-flash-exp:free",
  "google/gemini-2.0-flash-lite-001",
  "meta-llama/llama-3.3-70b-instruct:free",
  "openai/gpt-4o-mini",
];

function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    const startIdx = candidate.indexOf("{");
    const endIdx = candidate.lastIndexOf("}");
    if (startIdx !== -1 && endIdx > startIdx) {
      return JSON.parse(candidate.slice(startIdx, endIdx + 1));
    }
    throw new Error("AI response did not contain valid JSON");
  }
}

async function callOpenRouterJson<T>(
  systemPrompt: string,
  userPrompt: string,
  schema: z.ZodType<T>,
  temperature = 0.4,
): Promise<T> {
  const apiKey = env.OPENROUTER_API_KEY || process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured");
  }

  const uniqueModels = Array.from(new Set(OPENROUTER_MODELS.filter(Boolean)));
  let lastError: Error | null = null;

  for (const modelId of uniqueModels) {
    try {
      const response = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
            "HTTP-Referer": env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
            "X-Title": "API Pilot",
          },
          body: JSON.stringify({
            model: modelId,
            temperature,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
          }),
        },
      );

      if (!response.ok) {
        const errBody = await response.text().catch(() => "");
        lastError = new Error(
          `OpenRouter (${modelId}) failed (${response.status}): ${errBody.slice(0, 180)}`,
        );
        continue;
      }

      const payload = await response.json();
      const content = payload?.choices?.[0]?.message?.content;

      if (!content || typeof content !== "string") {
        lastError = new Error(`Empty response from model ${modelId}`);
        continue;
      }

      const parsed = extractJsonObject(content);
      return schema.parse(parsed);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
    }
  }

  throw lastError || new Error("All AI models failed to respond");
}

function buildHeuristicNameSuggestions(params: RequestSuggestionParams) {
  const methodVerbMap: Record<string, [string, string, string]> = {
    GET: ["Get", "Fetch", "List"],
    POST: ["Create", "Submit", "Add"],
    PUT: ["Update", "Replace", "Save"],
    PATCH: ["Patch", "Modify", "Update"],
    DELETE: ["Delete", "Remove", "Archive"],
  };

  const verbs = methodVerbMap[params.method] || ["Call", "Execute", "Run"];
  let resource = "Resource";

  if (params.url) {
    try {
      const parsed = new URL(
        params.url.startsWith("http")
          ? params.url
          : `https://example.com/${params.url}`,
      );
      const segments = parsed.pathname
        .split("/")
        .filter(
          (s) =>
            s &&
            !s.startsWith(":") &&
            !s.startsWith("{") &&
            !/^v\d+$/i.test(s) &&
            !/^\d+$/.test(s),
        );
      const last = segments[segments.length - 1];
      if (last) {
        resource = last
          .replace(/[-_]+/g, " ")
          .replace(/\b\w/g, (ch) => ch.toUpperCase());
      }
    } catch {
      // ignore
    }
  }

  return {
    suggestions: [
      {
        name: `${verbs[0]} ${resource}`,
        reasoning: `Clear REST naming convention for ${params.method} ${resource}`,
        confidence: 0.9,
      },
      {
        name: `${verbs[1]} ${resource} Details`,
        reasoning: `Descriptive label tailored to ${params.workspaceName}`,
        confidence: 0.82,
      },
      {
        name: `${verbs[2]} ${resource} Endpoint`,
        reasoning: `Alternative action-oriented request name`,
        confidence: 0.76,
      },
    ],
  };
}

export async function suggestRequestName(params: RequestSuggestionParams) {
  try {
    const systemPrompt = `You are an expert API developer assistant. Always respond with valid JSON matching:
{
  "suggestions": [
    { "name": "string (2-6 words)", "reasoning": "string", "confidence": 0.95 }
  ]
}
Provide exactly 3 concise, professional REST API request names.`;

    const userPrompt = `Workspace: ${params.workspaceName}
HTTP Method: ${params.method}
URL: ${params.url || "Not provided"}
Description: ${params.description || "Not provided"}

Return 3 relevant request name suggestions as JSON.`;

    const data = await callOpenRouterJson(
      systemPrompt,
      userPrompt,
      RequestNameSchema,
      0.6,
    );

    return { success: true, data, error: null };
  } catch (error) {
    console.warn("AI suggestRequestName fallback triggered:", error);
    return {
      success: true,
      data: buildHeuristicNameSuggestions(params),
      error: null,
    };
  }
}

export async function generateJsonBody({
  prompt,
  method = "POST",
  endpoint,
  context,
}: JsonBodyGenerationParams) {
  try {
    const systemPrompt = `You are an expert API developer assistant that generates realistic JSON request payloads.
Always respond with valid JSON matching:
{
  "jsonBody": { ... realistic JSON object or array ... },
  "explanation": "Brief summary of the generated payload",
  "suggestions": ["Optional improvement tip 1", "Optional improvement tip 2"]
}`;

    const userPrompt = `HTTP Method: ${method}
Endpoint: ${endpoint || "Not specified"}
Additional Context: ${context || "None"}
User Request: ${prompt}

Generate a clean, realistic, ready-to-send JSON payload.`;

    const data = await callOpenRouterJson(
      systemPrompt,
      userPrompt,
      JsonBodyResponseSchema,
      0.3,
    );

    let parsedJsonBody: unknown = data.jsonBody;
    if (typeof data.jsonBody === "string") {
      try {
        parsedJsonBody = JSON.parse(data.jsonBody);
      } catch {
        parsedJsonBody = data.jsonBody;
      }
    }

    return {
      success: true,
      data: {
        ...data,
        jsonBody: parsedJsonBody,
      },
      error: null,
    };
  } catch (error) {
    console.error("Error generating JSON body:", error);
    return {
      success: false,
      data: null,
      error:
        error instanceof Error
          ? error.message
          : "Failed to generate JSON body",
    };
  }
}

export async function generateSmartJsonBody(
  params: JsonBodyGenerationParams & { existingSchema?: Record<string, unknown> },
) {
  const schemaContext = params.existingSchema
    ? `Reference Schema: ${JSON.stringify(params.existingSchema)}`
    : params.context;
  return generateJsonBody({
    ...params,
    context: schemaContext,
  });
}

function buildHeuristicRequestFromPrompt(prompt: string) {
  const lower = prompt.toLowerCase();
  const method = lower.includes("delete") || lower.includes("remove")
    ? "DELETE"
    : lower.includes("patch")
      ? "PATCH"
      : lower.includes("put") || lower.includes("replace")
        ? "PUT"
        : lower.includes("post") || lower.includes("create") || lower.includes("submit")
          ? "POST"
          : "GET";

  const urlMatch = prompt.match(/https?:\/\/[^\s"'<>]+/i);
  let url = urlMatch ? urlMatch[0] : "https://jsonplaceholder.typicode.com/posts";
  let name = "Generated API Request";

  if (!urlMatch) {
    if (lower.includes("github")) {
      url = "https://api.github.com/users/vercel/repos";
      name = "Fetch GitHub Repositories";
    } else if (lower.includes("weather")) {
      url = "https://api.open-meteo.com/v1/forecast";
      name = "Get Weather Forecast";
    } else if (lower.includes("user")) {
      url = "https://jsonplaceholder.typicode.com/users";
      name = method === "POST" ? "Create User" : "List Users";
    } else if (lower.includes("stripe")) {
      url = "https://api.stripe.com/v1/customers";
      name = method === "POST" ? "Create Stripe Customer" : "List Stripe Customers";
    } else {
      name = `${method} API Endpoint`;
    }
  }

  const needsAuth =
    lower.includes("bearer") ||
    lower.includes("token") ||
    lower.includes("auth") ||
    lower.includes("stripe");

  return {
    name,
    method: method as "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
    url,
    headers:
      method !== "GET"
        ? [{ key: "Content-Type", value: "application/json", enabled: true }]
        : [{ key: "Accept", value: "application/json", enabled: true }],
    parameters: lower.includes("weather")
      ? [
          { key: "latitude", value: "37.77", enabled: true },
          { key: "longitude", value: "-122.41", enabled: true },
          { key: "current_weather", value: "true", enabled: true },
        ]
      : [],
    body:
      method !== "GET" && method !== "DELETE"
        ? JSON.stringify({ title: "Sample Item", active: true }, null, 2)
        : "",
    auth: needsAuth
      ? { type: "bearer" as const, token: "{{API_TOKEN}}" }
      : { type: "none" as const },
    explanation:
      "Built using local heuristic fallback (configure or refresh OpenRouter quota for full AI synthesis).",
  };
}

export async function buildRequestFromPrompt({
  prompt,
  workspaceName = "API Workspace",
}: BuildRequestParams) {
  try {
    const systemPrompt = `You are an expert API engineer. Convert the user's natural language description into a complete, ready-to-execute HTTP request JSON object.
Respond strictly with valid JSON matching:
{
  "name": "Short descriptive name (2-5 words)",
  "method": "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  "url": "Full realistic URL (use real public API URLs when named, or {{BASE_URL}}/... for custom APIs)",
  "headers": [{ "key": "Header-Name", "value": "Header-Value", "enabled": true }],
  "parameters": [{ "key": "param", "value": "value", "enabled": true }],
  "body": { ... } or "" (empty string for GET/DELETE),
  "auth": { "type": "none" | "bearer" | "basic" | "apikey", "token": "{{API_TOKEN}}" },
  "explanation": "1-2 sentence summary of what this request does"
}`;

    const userPrompt = `Workspace: ${workspaceName}
Request description: ${prompt}

Generate a complete, ready-to-send HTTP request.`;

    const data = await callOpenRouterJson(
      systemPrompt,
      userPrompt,
      BuiltRequestSchema,
      0.35,
    );

    const formattedBody =
      data.body === null || data.body === undefined
        ? ""
        : typeof data.body === "string"
          ? data.body
          : JSON.stringify(data.body, null, 2);

    return {
      success: true,
      data: {
        ...data,
        body: formattedBody,
      },
      error: null,
    };
  } catch (error) {
    console.warn("AI buildRequestFromPrompt fallback triggered:", error);
    return {
      success: true,
      data: buildHeuristicRequestFromPrompt(prompt),
      error: null,
    };
  }
}

function buildHeuristicResponseAnalysis(params: AnalyzeResponseParams) {
  const status = params.status ?? 0;
  const headersLower = Object.fromEntries(
    Object.entries(params.headers || {}).map(([k, v]) => [k.toLowerCase(), v]),
  );

  const securityNotes: string[] = [];
  const performanceNotes: string[] = [];
  const suggestedFixes: string[] = [];

  if (!headersLower["strict-transport-security"] && params.url.startsWith("https")) {
    securityNotes.push("Missing Strict-Transport-Security (HSTS) header.");
  }
  if (!headersLower["x-content-type-options"]) {
    securityNotes.push("Missing X-Content-Type-Options: nosniff header.");
  }
  if (headersLower["access-control-allow-origin"] === "*") {
    securityNotes.push("CORS allows wildcard origin (*); restrict in production if serving private data.");
  }

  if (typeof params.duration === "number") {
    if (params.duration > 1500) {
      performanceNotes.push(`Slow response latency (${params.duration}ms). Consider caching, pagination, or DB indexing.`);
    } else if (params.duration < 300) {
      performanceNotes.push(`Fast response time (${params.duration}ms).`);
    } else {
      performanceNotes.push(`Moderate response latency (${params.duration}ms).`);
    }
  }

  if (params.error || status === 0) {
    suggestedFixes.push("Verify the hostname, protocol (http/https), and that the target server is reachable.");
    return {
      summary: `The ${params.method} request to ${params.url} failed before receiving an HTTP response.`,
      healthStatus: "error" as const,
      rootCause: params.error || "Network or DNS connection failure.",
      securityNotes,
      performanceNotes,
      suggestedFixes,
    };
  }

  if (status === 401 || status === 403) {
    suggestedFixes.push("Open the Auth tab and configure a valid Bearer token, Basic credentials, or API key.");
    suggestedFixes.push("Confirm your token hasn't expired and has sufficient scopes/permissions.");
  } else if (status === 404) {
    suggestedFixes.push("Double-check the endpoint path, version prefix (e.g. /v1), and resource ID.");
  } else if (status === 400 || status === 422) {
    suggestedFixes.push("Validate required JSON body fields, data types, and Content-Type: application/json header.");
  } else if (status >= 500) {
    suggestedFixes.push("The upstream server encountered an internal error. Check server logs or retry with a minimal payload.");
  }

  const healthStatus =
    status >= 200 && status < 300
      ? ("healthy" as const)
      : status >= 400 && status < 500
        ? ("warning" as const)
        : ("error" as const);

  return {
    summary: `Received HTTP ${status} ${params.statusText || ""} from ${params.method} ${params.url} in ${params.duration ?? 0}ms.`.trim(),
    healthStatus,
    rootCause:
      status >= 400
        ? `Server returned ${status} ${params.statusText || "error"}. Inspect the response body for field-level details.`
        : undefined,
    securityNotes,
    performanceNotes,
    suggestedFixes,
  };
}

export async function analyzeApiResponse(params: AnalyzeResponseParams) {
  try {
    const truncatedBody = (params.body || "").slice(0, 3500);

    const systemPrompt = `You are a senior backend & API reliability engineer. Analyze the HTTP request and response and return structured diagnostics.
Respond strictly with valid JSON matching:
{
  "summary": "Clear 1-2 sentence explanation of what happened and what the payload contains",
  "healthStatus": "healthy" | "warning" | "error",
  "rootCause": "If status >= 400 or network error, explain the likely cause clearly (omit if healthy)",
  "securityNotes": ["Up to 3 concise security header / auth observations"],
  "performanceNotes": ["Up to 2 concise latency / caching / payload size observations"],
  "suggestedFixes": ["Up to 3 concrete, actionable next steps"]
}`;

    const userPrompt = `Request: ${params.method} ${params.url}
Status: ${params.status ?? 0} ${params.statusText || ""}
Latency: ${params.duration ?? 0}ms
Network Error: ${params.error || "None"}
Response Headers: ${JSON.stringify(params.headers || {})}
Response Body (truncated):
${truncatedBody || "(empty)"}`;

    const data = await callOpenRouterJson(
      systemPrompt,
      userPrompt,
      ResponseAnalysisSchema,
      0.3,
    );

    return { success: true, data, error: null };
  } catch (error) {
    console.warn("AI analyzeApiResponse fallback triggered:", error);
    return {
      success: true,
      data: buildHeuristicResponseAnalysis(params),
      error: null,
    };
  }
}

function buildHeuristicAssertions(params: GenerateTestsParams) {
  const assertions: Array<{
    target: "status" | "duration" | "header" | "jsonpath" | "body";
    property?: string;
    operator:
      | "equals"
      | "not_equals"
      | "contains"
      | "exists"
      | "less_than"
      | "greater_than"
      | "is_array"
      | "not_empty";
    expected?: string;
  }> = [
    {
      target: "status",
      operator: "equals",
      expected: String(params.status && params.status >= 200 && params.status < 300 ? params.status : 200),
    },
    {
      target: "duration",
      operator: "less_than",
      expected: "2000",
    },
    {
      target: "header",
      property: "content-type",
      operator: "contains",
      expected: "json",
    },
  ];

  if (params.body) {
    try {
      const parsed = JSON.parse(params.body);
      if (Array.isArray(parsed)) {
        assertions.push({
          target: "jsonpath",
          property: "length",
          operator: "greater_than",
          expected: "0",
        });
      } else if (parsed && typeof parsed === "object") {
        const keys = Object.keys(parsed).slice(0, 3);
        for (const key of keys) {
          assertions.push({
            target: "jsonpath",
            property: key,
            operator: "exists",
          });
        }
      }
    } catch {
      assertions.push({
        target: "body",
        operator: "not_empty",
      });
    }
  }

  return { assertions };
}

export async function generateAssertionsForRequest(params: GenerateTestsParams) {
  try {
    const truncatedBody = (params.body || "").slice(0, 2500);

    const systemPrompt = `You are a QA automation engineer generating executable API assertions.
Respond strictly with valid JSON matching:
{
  "assertions": [
    {
      "target": "status" | "duration" | "header" | "jsonpath" | "body",
      "property": "optional header name or dot/bracket JSON path like data.id or items[0].name",
      "operator": "equals" | "not_equals" | "contains" | "exists" | "less_than" | "greater_than" | "is_array" | "not_empty",
      "expected": "optional expected string value"
    }
  ]
}
Generate 4-6 high-value, realistic assertions based on the endpoint and sample response.`;

    const userPrompt = `Request: ${params.method} ${params.url}
Observed Status: ${params.status ?? 200}
Headers: ${JSON.stringify(params.headers || {})}
Sample Response Body:
${truncatedBody || "(no sample response yet — infer sensible REST checks)"}`;

    const data = await callOpenRouterJson(
      systemPrompt,
      userPrompt,
      GeneratedAssertionsSchema,
      0.3,
    );

    return { success: true, data, error: null };
  } catch (error) {
    console.warn("AI generateAssertions fallback triggered:", error);
    return {
      success: true,
      data: buildHeuristicAssertions(params),
      error: null,
    };
  }
}

export function validateGeneratedJson(jsonBody: Record<string, unknown>): {
  isValid: boolean;
  errors: string[];
  suggestions: string[];
} {
  const errors: string[] = [];
  const suggestions: string[] = [];

  try {
    const serialized = JSON.stringify(jsonBody);
    if (Object.keys(jsonBody).length === 0) {
      errors.push("Generated JSON is empty");
    }
    if (serialized.includes("null")) {
      suggestions.push("Consider replacing null values with realistic defaults");
    }
    return { isValid: errors.length === 0, errors, suggestions };
  } catch {
    return { isValid: false, errors: ["Invalid JSON structure"], suggestions };
  }
}
