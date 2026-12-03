"use client";

import { useEffect, useState } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { toast } from "sonner";
import { Plus, Save, Terminal, Unplug, Zap } from "lucide-react";
import RequestEditor from "./request-editor";
import TabBar from "./tab-bar";
import ImportCurlModal from "./import-curl-modal";
import { useRequestPlaygroundStore } from "../store/useRequestStore";
import SaveRequestToCollectionModal from "@/modules/collections/components/add-request-modal";
import { REST_METHOD } from "../../../../prisma/generated/enums";
import { useSaveRequest } from "../hooks/request";
import { Button } from "@/components/ui/button";

export default function PlaygroundPage() {
  const {
    tabs,
    activeTabId,
    addTab,
    markUnsaved,
    hydrateFromStorage,
    setImportCurlOpen,
  } = useRequestPlaygroundStore();

  useEffect(() => {
    hydrateFromStorage();
  }, [hydrateFromStorage]);

  const activeTab = tabs.find((tab) => tab.id === activeTabId);
  const { mutateAsync: saveExistingRequest, isPending: isSaving } =
    useSaveRequest(activeTab?.requestId);

  const [showSaveModal, setShowSaveModal] = useState(false);

  const getCurrentRequestData = () => {
    if (!activeTab) {
      return {
        name: "Untitled Request",
        method: REST_METHOD.GET,
        url: "https://echo.hoppscotch.io",
        headers: "[]",
        parameters: "[]",
        body: "",
      };
    }

    return {
      name: activeTab.title || "Untitled Request",
      method: (activeTab.method as REST_METHOD) || REST_METHOD.GET,
      url: activeTab.url || "",
      headers: activeTab.headers || "[]",
      parameters: activeTab.parameters || "[]",
      body: activeTab.body || "",
    };
  };

  const handleSaveRequest = async () => {
    const store = useRequestPlaygroundStore.getState();
    const currentTab = store.tabs.find((tab) => tab.id === store.activeTabId);

    if (!currentTab) {
      toast.error("No active request to save");
      return;
    }

    if (currentTab.collectionId && currentTab.requestId) {
      try {
        await saveExistingRequest({
          id: currentTab.requestId,
          url: currentTab.url || "",
          method: (currentTab.method as REST_METHOD) || REST_METHOD.GET,
          name: currentTab.title || "Untitled Request",
          body: currentTab.body || "",
          headers: currentTab.headers || "[]",
          parameters: currentTab.parameters || "[]",
        });

        markUnsaved(currentTab.id, false);
        toast.success("Request saved");
      } catch (err) {
        console.error("Failed to update request:", err);
        toast.error("Failed to save request");
      }
    } else {
      setShowSaveModal(true);
    }
  };

  // Save Request Hotkey
  useHotkeys(
    "ctrl+s, meta+s",
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      void handleSaveRequest();
    },
    {
      preventDefault: true,
      enableOnFormTags: true,
    },
    [handleSaveRequest],
  );

  // New Request Hotkey
  useHotkeys(
    "ctrl+g, meta+shift+n",
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      addTab();
      toast.success("New request tab created");
    },
    {
      preventDefault: true,
      enableOnFormTags: true,
    },
    [addTab],
  );

  // Empty State (when all tabs are closed)
  if (!activeTab) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-8 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/[0.08] bg-[#0e1118] shadow-xl">
          <Unplug className="h-7 w-7 text-indigo-400" />
        </div>

        <h3 className="text-lg font-semibold tracking-tight text-white">
          No open requests
        </h3>
        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-zinc-500">
          Open a saved request from your collections sidebar or start a fresh
          HTTP request right away.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Button
            type="button"
            onClick={() => addTab()}
            className="gap-2 bg-indigo-600 text-xs font-medium text-white hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" />
            New Request
            <kbd className="ml-1 rounded bg-white/15 px-1.5 py-0.5 text-[10px]">
              Ctrl+G
            </kbd>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => setImportCurlOpen(true)}
            className="gap-2 border-white/[0.09] bg-[#0e1118] text-xs font-medium text-zinc-200 hover:bg-white/[0.05]"
          >
            <Terminal className="h-3.5 w-3.5 text-indigo-400" />
            Import cURL
          </Button>
        </div>

        <div className="mt-8 grid w-full max-w-md grid-cols-2 gap-2.5 text-left">
          <button
            type="button"
            onClick={() => addTab()}
            className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-[#0e1118] p-3 transition-colors hover:border-indigo-500/30 hover:bg-white/[0.03]"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
              <Plus className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-medium text-zinc-200">New Request</p>
              <p className="text-[11px] text-zinc-500">Ctrl + G</p>
            </div>
          </button>

          <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-[#0e1118] p-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-400">
              <Save className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-medium text-zinc-200">Save Request</p>
              <p className="text-[11px] text-zinc-500">Ctrl + S</p>
            </div>
          </div>
        </div>

        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/[0.06] bg-white/[0.02] px-3.5 py-1.5 text-[11px] text-zinc-500">
          <Zap className="h-3.5 w-3.5 text-indigo-400" />
          Press{" "}
          <kbd className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-zinc-300">
            ⌘ K
          </kbd>{" "}
          for quick command search
        </div>

        <ImportCurlModal />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#090b10]">
      <TabBar />

      <div className="min-h-0 flex-1 overflow-y-auto">
        <RequestEditor onSaveRequest={handleSaveRequest} isSaving={isSaving} />
      </div>

      <SaveRequestToCollectionModal
        isModalOpen={showSaveModal}
        setIsModalOpen={setShowSaveModal}
        requestData={getCurrentRequestData()}
        initialName={getCurrentRequestData().name}
        activeTabId={activeTab.id}
      />

      <ImportCurlModal />
    </div>
  );
}
