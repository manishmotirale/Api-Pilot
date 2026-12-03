import { REST_METHOD } from "../../../../prisma/generated/enums";
import type { RequestAuth } from "../store/useRequestStore";

export interface ParsedCurlRequest {
  name: string;
  method: REST_METHOD;
  url: string;
  headers: Array<{ key: string; value: string; enabled: boolean }>;
  parameters: Array<{ key: string; value: string; enabled: boolean }>;
  body: string;
  bodyContentType: "application/json" | "text/plain";
  auth: RequestAuth;
}

/**
 * Tokenizes a shell command string handling single quotes, double quotes,
 * escaped characters, and backslash-newline continuations.
 */
function tokenizeShellCommand(input: string): string[] {
  const cleaned = input
    .replace(/\\\r?\n/g, " ")
    .replace(/\^\r?\n/g, " ") // Windows cmd line continuation
    .trim();

  const tokens: string[] = [];
  let current = "";
  let inSingle = false;
  let inDouble = false;
  let escaped = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];

    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }

    if (ch === "\\" && !inSingle) {
      escaped = true;
      continue;
    }

    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      continue;
    }

    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      continue;
    }

    if (/\s/.test(ch) && !inSingle && !inDouble) {
      if (current.length > 0) {
        tokens.push(current);
        current = "";
      }
      continue;
    }

    current += ch;
  }

  if (current.length > 0) {
    tokens.push(current);
  }

  return tokens;
}

function normalizeMethod(raw: string): REST_METHOD {
  const upper = raw.toUpperCase();
  if (Object.values(REST_METHOD).includes(upper as REST_METHOD)) {
    return upper as REST_METHOD;
  }
  return REST_METHOD.GET;
}

export function isCurlCommand(text: string): boolean {
  return /^\s*curl(?:\.exe)?\s+/i.test(text);
}

export function parseCurlCommand(curlText: string): ParsedCurlRequest {
  const tokens = tokenizeShellCommand(curlText);

  if (tokens.length === 0 || !/^curl(?:\.exe)?$/i.test(tokens[0])) {
    throw new Error("Input must start with a valid 'curl' command");
  }

  let methodExplicit: string | null = null;
  let url = "";
  const headers: Array<{ key: string; value: string; enabled: boolean }> = [];
  const dataParts: string[] = [];
  let auth: RequestAuth = { type: "none" };
  let forceGet = false;

  for (let i = 1; i < tokens.length; i++) {
    const token = tokens[i];

    if (token === "-X" || token === "--request") {
      if (tokens[i + 1]) {
        methodExplicit = tokens[++i];
      }
    } else if (token.startsWith("-X") && token.length > 2) {
      methodExplicit = token.slice(2);
    } else if (token === "-H" || token === "--header") {
      const headerStr = tokens[++i];
      if (headerStr) {
        const colonIdx = headerStr.indexOf(":");
        if (colonIdx > 0) {
          const key = headerStr.slice(0, colonIdx).trim();
          const value = headerStr.slice(colonIdx + 1).trim();

          if (
            key.toLowerCase() === "authorization" &&
            value.toLowerCase().startsWith("bearer ")
          ) {
            auth = {
              type: "bearer",
              token: value.slice(7).trim(),
            };
          } else {
            headers.push({ key, value, enabled: true });
          }
        }
      }
    } else if (
      token === "-d" ||
      token === "--data" ||
      token === "--data-raw" ||
      token === "--data-binary" ||
      token === "--data-urlencode"
    ) {
      if (tokens[i + 1] !== undefined) {
        dataParts.push(tokens[++i]);
      }
    } else if (token === "-u" || token === "--user") {
      const creds = tokens[++i];
      if (creds) {
        const sep = creds.indexOf(":");
        auth = {
          type: "basic",
          username: sep >= 0 ? creds.slice(0, sep) : creds,
          password: sep >= 0 ? creds.slice(sep + 1) : "",
        };
      }
    } else if (token === "-G" || token === "--get") {
      forceGet = true;
    } else if (token === "--url") {
      if (tokens[i + 1]) {
        url = tokens[++i];
      }
    } else if (token === "-A" || token === "--user-agent") {
      const ua = tokens[++i];
      if (ua) headers.push({ key: "User-Agent", value: ua, enabled: true });
    } else if (token === "-b" || token === "--cookie") {
      const cookie = tokens[++i];
      if (cookie) headers.push({ key: "Cookie", value: cookie, enabled: true });
    } else if (
      token === "-L" ||
      token === "--location" ||
      token === "-k" ||
      token === "--insecure" ||
      token === "-s" ||
      token === "--silent" ||
      token === "-i" ||
      token === "--include" ||
      token === "-v" ||
      token === "--verbose" ||
      token === "--compressed"
    ) {
      // Boolean flags without values
    } else if (!token.startsWith("-") && !url) {
      url = token;
    }
  }

  if (!url) {
    throw new Error("No URL found in the cURL command");
  }

  const parameters: Array<{ key: string; value: string; enabled: boolean }> = [];
  let cleanUrl = url;
  let derivedName = "Imported cURL Request";

  try {
    const parsedUrl = new URL(
      /^https?:\/\//i.test(url) ? url : `https://${url}`,
    );
    parsedUrl.searchParams.forEach((value, key) => {
      parameters.push({ key, value, enabled: true });
    });
    cleanUrl = `${parsedUrl.origin}${parsedUrl.pathname}`;
    const segments = parsedUrl.pathname.split("/").filter(Boolean);
    const tail = segments[segments.length - 1] || parsedUrl.hostname;
    derivedName = tail
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  } catch {
    // Keep raw URL if it contains {{VAR}} templates
  }

  const rawBody = dataParts.join("&");
  let formattedBody = rawBody;
  let bodyContentType: "application/json" | "text/plain" = "text/plain";

  if (rawBody.trim()) {
    try {
      const parsed = JSON.parse(rawBody);
      formattedBody = JSON.stringify(parsed, null, 2);
      bodyContentType = "application/json";
    } catch {
      bodyContentType = "text/plain";
    }
  } else {
    bodyContentType = "application/json";
  }

  const inferredMethod = forceGet
    ? REST_METHOD.GET
    : methodExplicit
      ? normalizeMethod(methodExplicit)
      : rawBody.trim()
        ? REST_METHOD.POST
        : REST_METHOD.GET;

  return {
    name: `${inferredMethod} ${derivedName}`,
    method: inferredMethod,
    url: cleanUrl,
    headers,
    parameters,
    body: formattedBody,
    bodyContentType,
    auth,
  };
}
