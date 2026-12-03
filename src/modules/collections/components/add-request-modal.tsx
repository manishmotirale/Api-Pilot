"use client";

import Modal from "@/components/ui/modal";
import { Check, ChevronRight, Folder, Loader2, Search } from "lucide-react";
import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { useAddRequestToCollection } from "@/modules/request/hooks/request";
import { useRequestPlaygroundStore } from "@/modules/request/store/useRequestStore";
import { useWorkspaceStore } from "@/modules/layout/store";
import { REST_METHOD } from "../../../../prisma/generated/enums";
import { useCollections } from "../hooks/collection";
import { getMethodStyle } from "@/modules/request/utils/method-styles";
import { cn } from "@/lib/utils";

interface RequestData {
  name: string;
  method: REST_METHOD;
  url: string;
  headers?: string;
  parameters?: string;
  body?: string;
}

interface SaveRequestToCollectionModalProps {
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
  requestData?: RequestData;
  initialName?: string;
  collectionId?: string;
  activeTabId?: string;
}

const SaveRequestToCollectionForm = ({
  isModalOpen,
  setIsModalOpen,
  requestData = {
    name: "Untitled Request",
    url: "https://echo.hoppscotch.io",
    method: REST_METHOD.GET,
    headers: "[]",
    parameters: "[]",
    body: "",
  },
  initialName = "Untitled Request",
  collectionId,
  activeTabId,
}: SaveRequestToCollectionModalProps) => {
  const [requestName, setRequestName] = useState(
    requestData.name || initialName,
  );
  const [chosenCollectionId, setChosenCollectionId] = useState(
    collectionId || "",
  );
  const [searchTerm, setSearchTerm] = useState("");

  const { selectedWorkspace } = useWorkspaceStore();
  const { updateTabFromSavedRequest, openRequestTab } =
    useRequestPlaygroundStore();

  const workspaceId = selectedWorkspace?.id;
  const {
    data: collections,
    isLoading,
    isError,
  } = useCollections(workspaceId);

  const selectedCollectionId =
    chosenCollectionId || collectionId || collections?.[0]?.id || "";

  const { mutateAsync, isPending } =
    useAddRequestToCollection(selectedCollectionId);

  const filteredCollections = useMemo(() => {
    if (!collections) return [];
    const query = searchTerm.trim().toLowerCase();
    if (!query) return collections;
    return collections.filter((c) => c.name.toLowerCase().includes(query));
  }, [collections, searchTerm]);

  const selectedCollection = collections?.find(
    (c) => c.id === selectedCollectionId,
  );

  const methodStyle = getMethodStyle(requestData.method);

  const handleSubmit = async () => {
    const trimmedName = requestName.trim();

    if (!trimmedName) {
      toast.error("Request name is required");
      return;
    }

    if (!workspaceId) {
      toast.error("No workspace selected");
      return;
    }

    if (!selectedCollectionId) {
      toast.error("Please select a collection first");
      return;
    }

    try {
      const saved = await mutateAsync({
        url: requestData.url.trim(),
        method: requestData.method,
        name: trimmedName,
        headers: requestData.headers ?? "[]",
        parameters: requestData.parameters ?? "[]",
        body: requestData.body ?? "",
      });

      if (activeTabId) {
        updateTabFromSavedRequest(activeTabId, {
          ...saved,
          collectionId: selectedCollectionId,
          workspaceId,
        });
      } else {
        openRequestTab({
          ...saved,
          collectionId: selectedCollectionId,
          workspaceId,
        });
      }

      toast.success("Request saved", {
        description: selectedCollection
          ? `Added to "${selectedCollection.name}"`
          : "Added to collection",
      });

      setIsModalOpen(false);
    } catch (error) {
      console.error("Failed to save request:", error);
      toast.error("Failed to save request");
    }
  };

  const handleClose = () => {
    if (isPending) return;
    setIsModalOpen(false);
  };

  return (
    <Modal
      title="Save Request"
      description="Save this request into a collection in your workspace."
      isOpen={isModalOpen}
      onClose={handleClose}
      onSubmit={handleSubmit}
      submitText={isPending ? "Saving..." : "Save Request"}
      submitDisabled={isPending || !selectedCollectionId}
      submitVariant="default"
    >
      <div className="space-y-4">
        {/* Request Name */}
        <div className="space-y-1.5">
          <label
            htmlFor="save-request-name"
            className="text-xs font-medium text-zinc-300"
          >
            Request Name
          </label>
          <div className="relative">
            <input
              id="save-request-name"
              type="text"
              value={requestName}
              disabled={isPending}
              autoFocus
              maxLength={100}
              placeholder="e.g. Get User Profile"
              onChange={(e) => setRequestName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !isPending) {
                  handleSubmit();
                }
              }}
              className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#131722] px-3 pr-20 text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/15"
            />
            <span
              className={cn(
                "absolute right-2 top-1/2 -translate-y-1/2 rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold",
                methodStyle.text,
                methodStyle.bg,
                methodStyle.border,
              )}
            >
              {requestData.method}
            </span>
          </div>
        </div>

        {/* Collection Picker */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-zinc-300">
              Collection
            </label>
            <div className="flex items-center gap-1 text-[11px] text-zinc-500">
              <span className="max-w-[140px] truncate">
                {selectedWorkspace?.name || "Workspace"}
              </span>
              <ChevronRight className="h-3 w-3" />
              <span className="text-zinc-300">Collections</span>
            </div>
          </div>

          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchTerm}
              disabled={isPending}
              placeholder="Filter collections..."
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-8 w-full rounded-lg border border-white/[0.08] bg-[#131722] pl-8 pr-3 text-xs text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-indigo-500/50"
            />
          </div>

          <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border border-white/[0.07] bg-[#0b0e14] p-1">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-6">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
                <span className="mt-1.5 text-xs text-zinc-500">
                  Loading collections...
                </span>
              </div>
            ) : isError ? (
              <p className="py-6 text-center text-xs text-rose-400">
                Failed to load collections
              </p>
            ) : filteredCollections.length === 0 ? (
              <div className="py-6 text-center">
                <Folder className="mx-auto h-5 w-5 text-zinc-700" />
                <p className="mt-1.5 text-xs text-zinc-500">
                  {searchTerm
                    ? "No matching collections"
                    : "No collections yet — create one in the sidebar first."}
                </p>
              </div>
            ) : (
              filteredCollections.map((collection) => {
                const isSelected = selectedCollectionId === collection.id;
                return (
                  <button
                    key={collection.id}
                    type="button"
                    disabled={isPending}
                    onClick={() => setChosenCollectionId(collection.id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors",
                      isSelected
                        ? "border border-indigo-500/30 bg-indigo-500/10 text-indigo-200"
                        : "border border-transparent text-zinc-300 hover:bg-white/[0.04]",
                    )}
                  >
                    <Folder
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        isSelected ? "text-indigo-400" : "text-zinc-500",
                      )}
                    />
                    <span className="min-w-0 flex-1 truncate text-xs font-medium">
                      {collection.name}
                    </span>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Request Preview */}
        {requestData.url && (
          <div className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-[#0b0e14] px-3 py-2">
            <span
              className={cn(
                "shrink-0 font-mono text-[10px] font-bold",
                methodStyle.text,
              )}
            >
              {requestData.method}
            </span>
            <span className="min-w-0 truncate font-mono text-[11px] text-zinc-400">
              {requestData.url}
            </span>
          </div>
        )}
      </div>
    </Modal>
  );
};

const SaveRequestToCollectionModal = (
  props: SaveRequestToCollectionModalProps,
) => {
  if (!props.isModalOpen) return null;
  return (
    <SaveRequestToCollectionForm
      key={`${props.collectionId ?? "any"}-${props.activeTabId ?? "new"}-${props.initialName ?? ""}`}
      {...props}
    />
  );
};

export default SaveRequestToCollectionModal;
