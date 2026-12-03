import { create } from "zustand";
import { nanoid } from "nanoid";
import type { ResponseData } from "../components/response-viewer";
import type { RequestAssertion } from "../utils/assertions";
import type { ResponseAnalysisResult } from "@/modules/ai/types";

export type AuthType = "none" | "bearer" | "basic" | "apikey";

export interface RequestAuth {
  type: AuthType;
  token?: string;
  username?: string;
  password?: string;
  apiKeyName?: string;
  apiKeyValue?: string;
  apiKeyLocation?: "header" | "query";
}

export interface LocalHistoryEntry {
  id: string;
  requestId?: string;
  name: string;
  method: string;
  url: string;
  headers?: string;
  parameters?: string;
  body?: string;
  status: number;
  statusText: string;
  duration: number;
  timestamp: string;
}

interface SavedRequest {
  id: string;
  name: string;
  method: string;
  url: string;
  body?: unknown;
  headers?: unknown;
  parameters?: unknown;
  collectionId?: string;
  workspaceId?: string;
}

export type RequestTab = {
  id: string;
  title: string;
  method: string;
  url: string;
  body?: string;
  bodyContentType?: "application/json" | "text/plain";
  headers?: string;
  parameters?: string;
  auth?: RequestAuth;
  assertions?: RequestAssertion[];
  unsavedChanges?: boolean;
  requestId?: string;
  collectionId?: string;
  workspaceId?: string;
};

function toStringField(val: unknown): string {
  if (val === undefined || val === null) return "";
  if (typeof val === "string") return val;
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

const STORAGE_KEY = "api-pilot-playground-v1";
const initialTabId = "default-request-tab";

const defaultTab: RequestTab = {
  id: initialTabId,
  title: "Echo Test",
  method: "GET",
  url: "https://echo.hoppscotch.io",
  body: "",
  bodyContentType: "application/json",
  headers: "[]",
  parameters: "[]",
  auth: { type: "none" },
  assertions: [],
  unsavedChanges: false,
};

function persistToStorage(
  tabs: RequestTab[],
  activeTabId: string | null,
  localHistory: LocalHistoryEntry[],
) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ tabs, activeTabId, localHistory }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

type PlaygroundState = {
  tabs: RequestTab[];
  activeTabId: string | null;
  responsesByTab: Record<string, ResponseData>;
  previousResponsesByTab: Record<string, ResponseData>;
  aiAnalysisByTab: Record<string, ResponseAnalysisResult>;
  runningTabIds: Record<string, boolean>;
  localHistory: LocalHistoryEntry[];
  importCurlOpen: boolean;
  hasHydrated: boolean;

  hydrateFromStorage: () => void;
  setImportCurlOpen: (open: boolean) => void;
  addTab: (preset?: Partial<RequestTab>) => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  updateTab: (id: string, data: Partial<RequestTab>) => void;
  markUnsaved: (id: string, value: boolean) => void;
  openRequestTab: (req: SavedRequest) => void;
  updateTabFromSavedRequest: (tabId: string, savedRequest: SavedRequest) => void;
  removeRequestTabByRequestId: (requestId: string) => void;
  syncRenamedRequest: (requestId: string, newName: string) => void;
  setTabResponse: (tabId: string, data: ResponseData | null) => void;
  setTabAiAnalysis: (tabId: string, analysis: ResponseAnalysisResult | null) => void;
  setTabRunning: (tabId: string, running: boolean) => void;
  addLocalHistory: (entry: Omit<LocalHistoryEntry, "id" | "timestamp">) => void;
  clearLocalHistory: () => void;

  // Backwards compatibility
  responseViewerData: ResponseData | null;
  setResponseViewerData: (data: ResponseData) => void;
};

export const useRequestPlaygroundStore = create<PlaygroundState>((set, get) => ({
  tabs: [defaultTab],
  activeTabId: initialTabId,
  responsesByTab: {},
  previousResponsesByTab: {},
  aiAnalysisByTab: {},
  runningTabIds: {},
  localHistory: [],
  importCurlOpen: false,
  hasHydrated: false,
  responseViewerData: null,

  hydrateFromStorage: () => {
    if (get().hasHydrated || typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.tabs) && parsed.tabs.length > 0) {
          const validActive = parsed.tabs.some(
            (t: RequestTab) => t.id === parsed.activeTabId,
          )
            ? parsed.activeTabId
            : parsed.tabs[0].id;
          set({
            tabs: parsed.tabs,
            activeTabId: validActive,
            localHistory: Array.isArray(parsed.localHistory)
              ? parsed.localHistory
              : [],
            hasHydrated: true,
          });
          return;
        }
      }
    } catch {
      // ignore corrupted storage
    }
    set({ hasHydrated: true });
  },

  setImportCurlOpen: (open) => set({ importCurlOpen: open }),

  setResponseViewerData: (data) => {
    const activeId = get().activeTabId;
    if (activeId) {
      get().setTabResponse(activeId, data);
    } else {
      set({ responseViewerData: data });
    }
  },

  setTabResponse: (tabId, data) =>
    set((state) => {
      const next = { ...state.responsesByTab };
      const prevMap = { ...state.previousResponsesByTab };
      const nextAi = { ...state.aiAnalysisByTab };

      if (data === null) {
        delete next[tabId];
        delete prevMap[tabId];
        delete nextAi[tabId];
      } else {
        if (state.responsesByTab[tabId]) {
          prevMap[tabId] = state.responsesByTab[tabId];
        }
        next[tabId] = data;
        // Clear stale AI analysis when a fresh response arrives
        delete nextAi[tabId];
      }

      return {
        responsesByTab: next,
        previousResponsesByTab: prevMap,
        aiAnalysisByTab: nextAi,
        responseViewerData:
          state.activeTabId === tabId ? data : state.responseViewerData,
      };
    }),

  setTabAiAnalysis: (tabId, analysis) =>
    set((state) => {
      const next = { ...state.aiAnalysisByTab };
      if (analysis === null) {
        delete next[tabId];
      } else {
        next[tabId] = analysis;
      }
      return { aiAnalysisByTab: next };
    }),

  setTabRunning: (tabId, running) =>
    set((state) => ({
      runningTabIds: { ...state.runningTabIds, [tabId]: running },
    })),

  addLocalHistory: (entry) =>
    set((state) => {
      const nextHistory = [
        {
          ...entry,
          id: nanoid(),
          timestamp: new Date().toISOString(),
        },
        ...state.localHistory,
      ].slice(0, 50);
      persistToStorage(state.tabs, state.activeTabId, nextHistory);
      return { localHistory: nextHistory };
    }),

  clearLocalHistory: () =>
    set((state) => {
      persistToStorage(state.tabs, state.activeTabId, []);
      return { localHistory: [] };
    }),

  addTab: (preset) =>
    set((state) => {
      const newTab: RequestTab = {
        id: nanoid(),
        title: preset?.title || "Untitled Request",
        method: preset?.method || "GET",
        url: preset?.url ?? "",
        body: preset?.body ?? "",
        bodyContentType: preset?.bodyContentType || "application/json",
        headers: preset?.headers ?? "[]",
        parameters: preset?.parameters ?? "[]",
        auth: preset?.auth || { type: "none" },
        assertions: preset?.assertions || [],
        unsavedChanges: preset?.unsavedChanges ?? true,
        requestId: preset?.requestId,
        collectionId: preset?.collectionId,
        workspaceId: preset?.workspaceId,
      };
      const nextTabs = [...state.tabs, newTab];
      persistToStorage(nextTabs, newTab.id, state.localHistory);
      return {
        tabs: nextTabs,
        activeTabId: newTab.id,
        responseViewerData: null,
      };
    }),

  closeTab: (id) =>
    set((state) => {
      const idx = state.tabs.findIndex((t) => t.id === id);
      const newTabs = state.tabs.filter((t) => t.id !== id);
      const nextResponses = { ...state.responsesByTab };
      const nextPrev = { ...state.previousResponsesByTab };
      const nextAi = { ...state.aiAnalysisByTab };
      delete nextResponses[id];
      delete nextPrev[id];
      delete nextAi[id];

      let newActive = state.activeTabId;
      if (state.activeTabId === id) {
        if (newTabs.length === 0) {
          newActive = null;
        } else {
          const fallbackIdx = Math.min(idx, newTabs.length - 1);
          newActive = newTabs[Math.max(0, fallbackIdx)].id;
        }
      }

      persistToStorage(newTabs, newActive, state.localHistory);
      return {
        tabs: newTabs,
        activeTabId: newActive,
        responsesByTab: nextResponses,
        previousResponsesByTab: nextPrev,
        aiAnalysisByTab: nextAi,
        responseViewerData: newActive ? nextResponses[newActive] ?? null : null,
      };
    }),

  setActiveTab: (id) =>
    set((state) => {
      persistToStorage(state.tabs, id, state.localHistory);
      return {
        activeTabId: id,
        responseViewerData: state.responsesByTab[id] ?? null,
      };
    }),

  updateTab: (id, data) =>
    set((state) => {
      const nextTabs = state.tabs.map((t) =>
        t.id === id
          ? {
              ...t,
              ...data,
              unsavedChanges:
                data.unsavedChanges !== undefined ? data.unsavedChanges : true,
            }
          : t,
      );
      persistToStorage(nextTabs, state.activeTabId, state.localHistory);
      return { tabs: nextTabs };
    }),

  markUnsaved: (id, value) =>
    set((state) => {
      const nextTabs = state.tabs.map((t) =>
        t.id === id ? { ...t, unsavedChanges: value } : t,
      );
      persistToStorage(nextTabs, state.activeTabId, state.localHistory);
      return { tabs: nextTabs };
    }),

  openRequestTab: (req) =>
    set((state) => {
      const existing = state.tabs.find((t) => t.requestId === req.id);
      if (existing) {
        persistToStorage(state.tabs, existing.id, state.localHistory);
        return {
          activeTabId: existing.id,
          responseViewerData: state.responsesByTab[existing.id] ?? null,
        };
      }

      const newTab: RequestTab = {
        id: nanoid(),
        title: req.name || "Untitled Request",
        method: req.method || "GET",
        url: req.url || "",
        body: toStringField(req.body),
        bodyContentType: "application/json",
        headers: toStringField(req.headers) || "[]",
        parameters: toStringField(req.parameters) || "[]",
        auth: { type: "none" },
        assertions: [],
        requestId: req.id,
        collectionId: req.collectionId,
        workspaceId: req.workspaceId,
        unsavedChanges: false,
      };

      const nextTabs = [...state.tabs, newTab];
      persistToStorage(nextTabs, newTab.id, state.localHistory);
      return {
        tabs: nextTabs,
        activeTabId: newTab.id,
        responseViewerData: null,
      };
    }),

  updateTabFromSavedRequest: (tabId, savedRequest) =>
    set((state) => {
      const nextTabs = state.tabs.map((t) =>
        t.id === tabId
          ? {
              ...t,
              requestId: savedRequest.id,
              collectionId: savedRequest.collectionId ?? t.collectionId,
              title: savedRequest.name,
              method: savedRequest.method,
              url: savedRequest.url,
              body:
                savedRequest.body !== undefined
                  ? toStringField(savedRequest.body)
                  : t.body,
              headers:
                savedRequest.headers !== undefined
                  ? toStringField(savedRequest.headers)
                  : t.headers,
              parameters:
                savedRequest.parameters !== undefined
                  ? toStringField(savedRequest.parameters)
                  : t.parameters,
              unsavedChanges: false,
            }
          : t,
      );
      persistToStorage(nextTabs, state.activeTabId, state.localHistory);
      return { tabs: nextTabs };
    }),

  removeRequestTabByRequestId: (requestId) => {
    const tab = get().tabs.find((t) => t.requestId === requestId);
    if (tab) {
      get().closeTab(tab.id);
    }
  },

  syncRenamedRequest: (requestId, newName) =>
    set((state) => {
      const nextTabs = state.tabs.map((t) =>
        t.requestId === requestId ? { ...t, title: newName } : t,
      );
      persistToStorage(nextTabs, state.activeTabId, state.localHistory);
      return { tabs: nextTabs };
    }),
}));
