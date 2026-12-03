import { RequestAuth, RequestTab } from "../store/useRequestStore";
import { entriesToRecord } from "./method-styles";
import { interpolateVariables } from "@/modules/environments/store/useEnvironmentStore";

export type CodeLanguage = "curl" | "fetch" | "axios" | "python" | "go";

export function applyAuthToRequest(
  auth: RequestAuth | undefined,
  headers: Record<string, string>,
  params: Record<string, string>,
  variables: Record<string, string>,
) {
  if (!auth || auth.type === "none") return;

  if (auth.type === "bearer" && auth.token?.trim()) {
    const token = interpolateVariables(auth.token.trim(), variables);
    headers["Authorization"] = `Bearer ${token}`;
  } else if (auth.type === "basic" && (auth.username || auth.password)) {
    const user = interpolateVariables(auth.username || "", variables);
    const pass = interpolateVariables(auth.password || "", variables);
    const encoded =
      typeof btoa === "function"
        ? btoa(`${user}:${pass}`)
        : Buffer.from(`${user}:${pass}`).toString("base64");
    headers["Authorization"] = `Basic ${encoded}`;
  } else if (auth.type === "apikey" && auth.apiKeyName?.trim()) {
    const keyName = interpolateVariables(auth.apiKeyName.trim(), variables);
    const keyValue = interpolateVariables(auth.apiKeyValue || "", variables);
    if (auth.apiKeyLocation === "query") {
      params[keyName] = keyValue;
    } else {
      headers[keyName] = keyValue;
    }
  }
}

function buildResolvedUrl(baseUrl: string, params: Record<string, string>): string {
  const trimmed = baseUrl.trim() || "https://api.example.com";
  const entries = Object.entries(params);
  if (entries.length === 0) return trimmed;

  try {
    const urlObj = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    for (const [k, v] of entries) {
      urlObj.searchParams.set(k, v);
    }
    return urlObj.toString();
  } catch {
    const qs = entries
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join("&");
    return `${trimmed}${trimmed.includes("?") ? "&" : "?"}${qs}`;
  }
}

export function generateCodeSnippet(
  tab: RequestTab,
  language: CodeLanguage,
  variables: Record<string, string> = {},
): string {
  const method = (tab.method || "GET").toUpperCase();
  const rawHeaders = entriesToRecord(tab.headers);
  const rawParams = entriesToRecord(tab.parameters);

  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawHeaders)) {
    headers[interpolateVariables(k, variables)] = interpolateVariables(v, variables);
  }

  const params: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawParams)) {
    params[interpolateVariables(k, variables)] = interpolateVariables(v, variables);
  }

  applyAuthToRequest(tab.auth, headers, params, variables);

  const resolvedUrl = buildResolvedUrl(
    interpolateVariables(tab.url || "https://api.example.com", variables),
    params,
  );

  const allowsBody = !["GET", "HEAD"].includes(method);
  const rawBody = allowsBody && tab.body?.trim()
    ? interpolateVariables(tab.body.trim(), variables)
    : "";

  if (rawBody && !Object.keys(headers).some((h) => h.toLowerCase() === "content-type")) {
    headers["Content-Type"] = tab.bodyContentType || "application/json";
  }

  switch (language) {
    case "curl": {
      const lines = [`curl --location --request ${method} '${resolvedUrl}'`];
      for (const [k, v] of Object.entries(headers)) {
        lines.push(`  --header '${k}: ${v.replace(/'/g, "'\\''")}'`);
      }
      if (rawBody) {
        lines.push(`  --data '${rawBody.replace(/'/g, "'\\''")}'`);
      }
      return lines.join(" \\\n");
    }

    case "fetch": {
      const options: string[] = [`  method: "${method}",`];
      if (Object.keys(headers).length > 0) {
        options.push(
          `  headers: ${JSON.stringify(headers, null, 2).replace(/\n/g, "\n  ")},`,
        );
      }
      if (rawBody) {
        try {
          const parsed = JSON.parse(rawBody);
          options.push(
            `  body: JSON.stringify(${JSON.stringify(parsed, null, 2).replace(/\n/g, "\n  ")}),`,
          );
        } catch {
          options.push(`  body: ${JSON.stringify(rawBody)},`);
        }
      }
      return `const response = await fetch("${resolvedUrl}", {\n${options.join("\n")}\n});\n\nconst data = await response.json();\nconsole.log(data);`;
    }

    case "axios": {
      const cfg: Record<string, unknown> = {
        method,
        url: resolvedUrl,
      };
      if (Object.keys(headers).length > 0) cfg.headers = headers;
      if (rawBody) {
        try {
          cfg.data = JSON.parse(rawBody);
        } catch {
          cfg.data = rawBody;
        }
      }
      return `import axios from "axios";\n\nconst { data } = await axios(${JSON.stringify(cfg, null, 2)});\nconsole.log(data);`;
    }

    case "python": {
      const lines = [`import requests\n`, `url = "${resolvedUrl}"`];
      if (Object.keys(headers).length > 0) {
        lines.push(`headers = ${JSON.stringify(headers, null, 2)}`);
      }
      let bodyArg = "";
      if (rawBody) {
        try {
          const parsed = JSON.parse(rawBody);
          lines.push(
            `payload = ${JSON.stringify(parsed, null, 2)
              .replace(/\btrue\b/g, "True")
              .replace(/\bfalse\b/g, "False")
              .replace(/\bnull\b/g, "None")}`,
          );
          bodyArg = ", json=payload";
        } catch {
          lines.push(`payload = ${JSON.stringify(rawBody)}`);
          bodyArg = ", data=payload";
        }
      }
      const headerArg = Object.keys(headers).length > 0 ? ", headers=headers" : "";
      lines.push(
        `\nresponse = requests.request("${method}", url${headerArg}${bodyArg})`,
        `print(response.status_code)`,
        `print(response.text)`,
      );
      return lines.join("\n");
    }

    case "go": {
      const bodySetup = rawBody
        ? `payload := strings.NewReader(${JSON.stringify(rawBody)})\n\treq, err := http.NewRequest("${method}", "${resolvedUrl}", payload)`
        : `req, err := http.NewRequest("${method}", "${resolvedUrl}", nil)`;
      const headerLines = Object.entries(headers)
        .map(([k, v]) => `\treq.Header.Add(${JSON.stringify(k)}, ${JSON.stringify(v)})`)
        .join("\n");
      return `package main\n\nimport (\n\t"fmt"\n\t"io"\n\t"net/http"${rawBody ? '\n\t"strings"' : ""}\n)\n\nfunc main() {\n\t${bodySetup}\n\tif err != nil {\n\t\tpanic(err)\n\t}\n${headerLines ? `${headerLines}\n` : ""}\tres, err := http.DefaultClient.Do(req)\n\tif err != nil {\n\t\tpanic(err)\n\t}\n\tdefer res.Body.Close()\n\n\tbody, _ := io.ReadAll(res.Body)\n\tfmt.Println(string(body))\n}`;
    }
  }
}
