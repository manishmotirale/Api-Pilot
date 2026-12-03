"use server";

import db from "@/lib/db";
import { currentUser } from "@/modules/authentication/actions";
import type { Prisma } from "../../../../prisma/generated/client";
import { REST_METHOD } from "../../../../prisma/generated/enums";
import axios, { AxiosRequestConfig } from "axios";

export type Request = {
  name: string;
  method: REST_METHOD;
  url: string;
  body?: string;
  headers?: string;
  parameters?: string;
};

/**
 * Converts key-value JSON (either Array<{key, value, enabled}> or Record<string, string>)
 * into a clean Record<string, string> for Axios.
 */
function normalizeKeyValueMap(input: unknown): Record<string, string> | undefined {
  if (!input) return undefined;

  let parsed: unknown = input;
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) return undefined;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return undefined;
    }
  }

  if (Array.isArray(parsed)) {
    const record: Record<string, string> = {};
    for (const item of parsed) {
      if (
        item &&
        typeof item === "object" &&
        (item as { enabled?: boolean }).enabled !== false
      ) {
        const key = String((item as { key?: string }).key ?? "").trim();
        const value = String((item as { value?: string }).value ?? "");
        if (key) {
          record[key] = value;
        }
      }
    }
    return Object.keys(record).length > 0 ? record : undefined;
  }

  if (typeof parsed === "object" && parsed !== null) {
    const record: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      const key = k.trim();
      if (key && v !== undefined && v !== null) {
        record[key] = String(v);
      }
    }
    return Object.keys(record).length > 0 ? record : undefined;
  }

  return undefined;
}

export const addRequestToCollection = async (
  collectionId: string,
  value: Request,
) => {
  try {
    const request = await db.request.create({
      data: {
        collectionId,
        name: value.name,
        method: value.method,
        url: value.url,
        body: value.body ?? "",
        headers: value.headers ?? "[]",
        parameters: value.parameters ?? "[]",
      },
    });

    return request;
  } catch (error) {
    console.error("Error adding request to collection:", error);
    throw new Error(
      `Failed to add request: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
};

export const saveRequest = async (id: string, value: Request) => {
  try {
    const request = await db.request.update({
      where: { id },
      data: {
        name: value.name,
        method: value.method,
        url: value.url,
        body: value.body ?? "",
        headers: value.headers ?? "[]",
        parameters: value.parameters ?? "[]",
      },
    });

    return request;
  } catch (error) {
    console.error("Error saving request:", error);
    throw new Error(
      `Failed to save request: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
};

export const renameRequest = async (id: string, name: string) => {
  try {
    return await db.request.update({
      where: { id },
      data: { name: name.trim() },
    });
  } catch (error) {
    console.error("Error renaming request:", error);
    throw new Error(
      `Failed to rename request: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
};

export const deleteRequest = async (id: string) => {
  try {
    await db.request.delete({
      where: { id },
    });
    return { success: true };
  } catch (error) {
    console.error("Error deleting request:", error);
    throw new Error(
      `Failed to delete request: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
};

export const duplicateRequest = async (id: string) => {
  try {
    const existing = await db.request.findUnique({ where: { id } });
    if (!existing) throw new Error("Request not found");

    return await db.request.create({
      data: {
        collectionId: existing.collectionId,
        name: `${existing.name} (Copy)`,
        method: existing.method,
        url: existing.url,
        body: existing.body ?? undefined,
        headers: existing.headers ?? undefined,
        parameters: existing.parameters ?? undefined,
      },
    });
  } catch (error) {
    console.error("Error duplicating request:", error);
    throw new Error(
      `Failed to duplicate request: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
};

export const getAllRequestFromCollection = async (collectionId: string) => {
  try {
    return await db.request.findMany({
      where: { collectionId },
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    console.error("Error fetching requests:", error);
    throw new Error(
      `Failed to fetch requests: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
};

export const getWorkspaceCollectionsWithRequests = async (
  workspaceId: string,
) => {
  const user = await currentUser();
  if (!user) throw new Error("Unauthorized");

  return db.collection.findMany({
    where: { workspaceId },
    include: {
      requests: {
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { createdAt: "asc" },
  });
};

export const getWorkspaceRequestHistory = async (workspaceId: string) => {
  const user = await currentUser();
  if (!user) throw new Error("Unauthorized");

  return db.requestRun.findMany({
    where: {
      request: {
        collection: {
          workspaceId,
        },
      },
    },
    include: {
      request: {
        select: {
          id: true,
          name: true,
          method: true,
          url: true,
          headers: true,
          parameters: true,
          body: true,
          collectionId: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
};

export const clearWorkspaceRequestHistory = async (workspaceId: string) => {
  const user = await currentUser();
  if (!user) throw new Error("Unauthorized");

  await db.requestRun.deleteMany({
    where: {
      request: {
        collection: {
          workspaceId,
        },
      },
    },
  });

  return { success: true };
};

export const importCollectionWithRequests = async (
  workspaceId: string,
  payload: {
    name: string;
    requests: Array<{
      name: string;
      method: REST_METHOD;
      url: string;
      headers?: string;
      parameters?: string;
      body?: string;
    }>;
  },
) => {
  const user = await currentUser();
  if (!user) throw new Error("Unauthorized");

  const validMethods = new Set<string>(Object.values(REST_METHOD));

  return db.collection.create({
    data: {
      workspaceId,
      name: payload.name.trim() || "Imported Collection",
      requests: {
        create: payload.requests.map((req) => ({
          name: req.name || "Untitled Request",
          method: validMethods.has(req.method) ? req.method : REST_METHOD.GET,
          url: req.url || "",
          headers: req.headers ?? "[]",
          parameters: req.parameters ?? "[]",
          body: req.body ?? "",
        })),
      },
    },
    include: {
      requests: true,
    },
  });
};

export async function sendRequest(req: {
  method: string;
  url: string;
  headers?: Record<string, string> | unknown;
  params?: Record<string, string> | unknown;
  body?: unknown;
}) {
  const trimmedUrl = req.url?.trim();
  if (!trimmedUrl) {
    return {
      error: "Please enter a request URL",
      status: 0,
      statusText: "Invalid URL",
      duration: 0,
      size: 0,
      headers: {},
      data: null,
    };
  }

  let normalizedUrl = trimmedUrl;
  if (!/^https?:\/\//i.test(normalizedUrl)) {
    normalizedUrl = `https://${normalizedUrl}`;
  }

  try {
    new URL(normalizedUrl);
  } catch {
    return {
      error: `Invalid URL format: "${trimmedUrl}"`,
      status: 0,
      statusText: "Invalid URL",
      duration: 0,
      size: 0,
      headers: {},
      data: null,
    };
  }

  const normalizedHeaders: Record<string, string> = {
    ...(normalizeKeyValueMap(req.headers) || {}),
  };
  const normalizedParams = normalizeKeyValueMap(req.params);

  const methodUpper = (req.method || "GET").toUpperCase();
  const allowsBody = !["GET", "HEAD"].includes(methodUpper);

  let requestBody: unknown = undefined;
  if (allowsBody && req.body !== undefined && req.body !== null) {
    if (typeof req.body === "string") {
      const trimmedBody = req.body.trim();
      if (trimmedBody.length > 0) {
        try {
          requestBody = JSON.parse(trimmedBody);
          const hasContentType = Object.keys(normalizedHeaders).some(
            (h) => h.toLowerCase() === "content-type",
          );
          if (!hasContentType) {
            normalizedHeaders["Content-Type"] = "application/json";
          }
        } catch {
          requestBody = req.body;
        }
      }
    } else {
      requestBody = req.body;
    }
  }

  const config: AxiosRequestConfig = {
    method: methodUpper,
    url: normalizedUrl,
    headers: normalizedHeaders,
    params: normalizedParams,
    data: requestBody,
    validateStatus: () => true,
    timeout: 30000,
    transformResponse: [(data) => data],
  };

  const start = performance.now();
  try {
    const res = await axios(config);
    const end = performance.now();
    const duration = Math.round(end - start);

    const rawString =
      typeof res.data === "string"
        ? res.data
        : res.data != null
          ? JSON.stringify(res.data)
          : "";

    let parsedData: unknown = rawString;
    if (rawString.trim().length > 0) {
      try {
        parsedData = JSON.parse(rawString);
      } catch {
        parsedData = rawString;
      }
    }

    const contentLengthHeader = res.headers["content-length"];
    const computedBytes = new TextEncoder().encode(rawString).length;
    const size = contentLengthHeader
      ? Number(contentLengthHeader) || computedBytes
      : computedBytes;

    const cleanHeaders: Record<string, string> = {};
    for (const [k, v] of Object.entries(res.headers || {})) {
      if (v !== undefined) {
        cleanHeaders[k] = Array.isArray(v) ? v.join(", ") : String(v);
      }
    }

    return {
      status: res.status,
      statusText: res.statusText || "",
      headers: cleanHeaders,
      data: parsedData,
      rawBody: rawString,
      duration,
      size,
    };
  } catch (error: unknown) {
    const end = performance.now();
    const axiosErr = error as { code?: string; message?: string };
    const message =
      axiosErr?.code === "ECONNABORTED"
        ? "Request timed out after 30 seconds"
        : axiosErr?.code === "ENOTFOUND"
          ? `Could not resolve host for ${normalizedUrl}`
          : axiosErr?.code === "ECONNREFUSED"
            ? `Connection refused by ${normalizedUrl}`
            : axiosErr?.message || "Network error occurred";

    return {
      error: message,
      duration: Math.round(end - start),
      status: 0,
      statusText: axiosErr?.code || "Network Error",
      headers: {},
      data: null,
      size: 0,
    };
  }
}

export async function run(requestId: string) {
  try {
    const request = await db.request.findUnique({
      where: { id: requestId },
    });

    if (!request) {
      throw new Error(`Request with id ${requestId} not found`);
    }

    const result = await sendRequest({
      method: request.method,
      url: request.url,
      headers: request.headers,
      params: request.parameters,
      body: request.body,
    });

    const requestRun = await db.requestRun.create({
      data: {
        requestId: request.id,
        status: result.status || 0,
        statusText: result.statusText || (result.error ? "Error" : null),
        headers: result.headers || {},
        body:
          result.data !== null && result.data !== undefined
            ? typeof result.data === "string"
              ? result.data
              : JSON.stringify(result.data)
            : result.error || null,
        durationMs: result.duration || 0,
      },
    });

    if (result.data !== null && result.data !== undefined && !result.error) {
      await db.request.update({
        where: { id: request.id },
        data: {
          response: result.data as Prisma.InputJsonValue,
          updatedAt: new Date(),
        },
      });
    }

    return {
      success: !result.error,
      requestRun,
      result,
    };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown error occurred";
    return {
      success: false,
      error: message,
      requestRun: null,
      result: {
        error: message,
        status: 0,
        statusText: "Error",
        duration: 0,
        size: 0,
        headers: {},
        data: null,
      },
    };
  }
}

export async function runDirect(requestData: {
  id: string;
  method: string;
  url: string;
  headers?: Record<string, string>;
  parameters?: Record<string, string>;
  body?: unknown;
}) {
  try {
    const result = await sendRequest({
      method: requestData.method,
      url: requestData.url,
      headers: requestData.headers,
      params: requestData.parameters,
      body: requestData.body,
    });

    const isTemporaryRequest = !requestData.id || requestData.id.startsWith("temp-");

    if (!isTemporaryRequest) {
      try {
        const requestRun = await db.requestRun.create({
          data: {
            requestId: requestData.id,
            status: result.status || 0,
            statusText: result.statusText || (result.error ? "Error" : null),
            headers: result.headers || {},
            body:
              result.data !== null && result.data !== undefined
                ? typeof result.data === "string"
                  ? result.data
                  : JSON.stringify(result.data)
                : result.error || null,
            durationMs: result.duration || 0,
          },
        });

        if (result.data !== null && result.data !== undefined && !result.error) {
          await db.request.update({
            where: { id: requestData.id },
            data: {
              response: result.data as Prisma.InputJsonValue,
              updatedAt: new Date(),
            },
          });
        }

        return {
          success: !result.error,
          requestRun,
          result,
        };
      } catch (dbErr) {
        console.warn("Could not persist request run (request may have been deleted):", dbErr);
      }
    }

    return {
      success: !result.error,
      requestRun: null,
      result,
    };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown error occurred";
    return {
      success: false,
      error: message,
      requestRun: null,
      result: {
        error: message,
        status: 0,
        statusText: "Error",
        duration: 0,
        size: 0,
        headers: {},
        data: null,
      },
    };
  }
}
