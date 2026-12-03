"use client";

import {
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Edit,
  EllipsisVertical,
  FilePlus,
  Folder,
  FolderOpen,
  Play,
  Trash,
} from "lucide-react";
import React, { useState } from "react";
import { toast } from "sonner";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import Modal from "@/components/ui/modal";
import { Input } from "@/components/ui/input";

import EditCollectionModal from "./edit-collection-model";
import DeleteCollectionModal from "./delete-collection-model";
import SaveRequestToCollectionModal from "./add-request-modal";
import CollectionRunnerModal from "./collection-runner-modal";
import {
  useDeleteRequest,
  useDuplicateRequest,
  useGetAllRequestsFromCollection,
  useRenameRequest,
} from "@/modules/request/hooks/request";
import { useRequestPlaygroundStore } from "@/modules/request/store/useRequestStore";
import { getMethodStyle } from "@/modules/request/utils/method-styles";
import { cn } from "@/lib/utils";

interface Props {
  collection: {
    id: string;
    name: string;
    updatedAt: Date;
    workspaceId: string;
  };
  searchQuery?: string;
}

const CollectionFolder = ({ collection, searchQuery = "" }: Props) => {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isAddRequestOpen, setIsAddRequestOpen] = useState(false);
  const [isRunnerOpen, setIsRunnerOpen] = useState(false);
  const [isOpen, setIsOpen] = useState(true);

  const [renamingRequest, setRenamingRequest] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [renameInput, setRenameInput] = useState("");
  const [deletingRequest, setDeletingRequest] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const {
    data: requestData,
    isPending,
    isError,
  } = useGetAllRequestsFromCollection(collection.id);

  const { mutateAsync: deleteReq, isPending: isDeletingReq } = useDeleteRequest(
    collection.id,
  );
  const { mutateAsync: renameReq, isPending: isRenamingReq } = useRenameRequest(
    collection.id,
  );
  const { mutateAsync: duplicateReq } = useDuplicateRequest(collection.id);

  const { openRequestTab, tabs, activeTabId } = useRequestPlaygroundStore();
  const activeTab = tabs.find((t) => t.id === activeTabId);

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredRequests = (requestData || []).filter((req) => {
    if (!normalizedSearch) return true;
    if (collection.name.toLowerCase().includes(normalizedSearch)) return true;
    return (
      req.name.toLowerCase().includes(normalizedSearch) ||
      req.url.toLowerCase().includes(normalizedSearch) ||
      req.method.toLowerCase().includes(normalizedSearch)
    );
  });

  const hasRequests = filteredRequests.length > 0;
  const effectiveOpen = normalizedSearch ? true : isOpen;

  const handleExportCollection = () => {
    const exportPayload = {
      name: collection.name,
      exportedAt: new Date().toISOString(),
      source: "api-pilot",
      requests: (requestData || []).map((req) => ({
        name: req.name,
        method: req.method,
        url: req.url,
        headers: req.headers,
        parameters: req.parameters,
        body: req.body,
      })),
    };

    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${collection.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported "${collection.name}"`);
  };

  const handleConfirmRename = async () => {
    if (!renamingRequest) return;
    const trimmed = renameInput.trim();
    if (!trimmed) {
      toast.error("Request name cannot be empty");
      return;
    }
    try {
      await renameReq({ id: renamingRequest.id, name: trimmed });
      toast.success("Request renamed");
      setRenamingRequest(null);
    } catch {
      toast.error("Failed to rename request");
    }
  };

  const handleConfirmDeleteRequest = async () => {
    if (!deletingRequest) return;
    try {
      await deleteReq(deletingRequest.id);
      toast.success(`Deleted "${deletingRequest.name}"`);
      setDeletingRequest(null);
    } catch {
      toast.error("Failed to delete request");
    }
  };

  const handleDuplicateRequest = async (id: string) => {
    try {
      await duplicateReq(id);
      toast.success("Request duplicated");
    } catch {
      toast.error("Failed to duplicate request");
    }
  };

  return (
    <>
      <Collapsible
        open={effectiveOpen}
        onOpenChange={setIsOpen}
        className="w-full"
      >
        <div className="w-full">
          <div className="group flex w-full items-center justify-between rounded-lg px-2 py-1.5 transition-colors hover:bg-white/[0.04]">
            <CollapsibleTrigger className="flex min-w-0 flex-1 items-center gap-2 text-left outline-none">
              <div className="flex h-4 w-4 shrink-0 items-center justify-center text-zinc-500">
                {effectiveOpen ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </div>

              {effectiveOpen ? (
                <FolderOpen className="h-4 w-4 shrink-0 text-indigo-400" />
              ) : (
                <Folder className="h-4 w-4 shrink-0 text-indigo-400/80" />
              )}

              <span className="min-w-0 flex-1 truncate text-xs font-medium text-zinc-200 group-hover:text-white">
                {collection.name}
              </span>

              {requestData && requestData.length > 0 && (
                <span className="shrink-0 rounded-full bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                  {requestData.length}
                </span>
              )}
            </CollapsibleTrigger>

            {/* Collection Actions */}
            <div className="ml-1 flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
              <button
                type="button"
                title="Run collection"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsRunnerOpen(true);
                }}
                className="flex h-6 w-6 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-emerald-500/15 hover:text-emerald-300"
              >
                <Play className="h-3 w-3 fill-current" />
              </button>

              <button
                type="button"
                title="Add request"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsAddRequestOpen(true);
                }}
                className="flex h-6 w-6 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-indigo-500/15 hover:text-indigo-300"
              >
                <FilePlus className="h-3.5 w-3.5" />
              </button>

              <DropdownMenu>
                <DropdownMenuTrigger
                  title="Collection options"
                  onClick={(e) => e.stopPropagation()}
                  className="flex h-6 w-6 items-center justify-center rounded-md text-zinc-500 outline-none transition-colors hover:bg-white/[0.08] hover:text-zinc-200"
                >
                  <EllipsisVertical className="h-3.5 w-3.5" />
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="end"
                  className="w-44 border-white/[0.08] bg-[#11151f]"
                >
                  <DropdownMenuItem
                    onClick={() => setIsRunnerOpen(true)}
                    className="cursor-pointer text-xs"
                  >
                    <Play className="mr-2 h-3.5 w-3.5 text-emerald-400" />
                    Run Collection
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={() => setIsAddRequestOpen(true)}
                    className="cursor-pointer text-xs"
                  >
                    <FilePlus className="mr-2 h-3.5 w-3.5 text-indigo-400" />
                    Add Request
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={() => setIsEditOpen(true)}
                    className="cursor-pointer text-xs"
                  >
                    <Edit className="mr-2 h-3.5 w-3.5 text-sky-400" />
                    Rename Collection
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={handleExportCollection}
                    className="cursor-pointer text-xs"
                  >
                    <Download className="mr-2 h-3.5 w-3.5 text-indigo-400" />
                    Export JSON
                  </DropdownMenuItem>

                  <DropdownMenuSeparator className="bg-white/[0.06]" />

                  <DropdownMenuItem
                    onClick={() => setIsDeleteOpen(true)}
                    className="cursor-pointer text-xs text-rose-400 focus:bg-rose-500/10 focus:text-rose-300"
                  >
                    <Trash className="mr-2 h-3.5 w-3.5" />
                    Delete Collection
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          <CollapsibleContent className="w-full">
            {isPending ? (
              <div className="ml-5 flex items-center gap-2 border-l border-white/[0.06] py-2 pl-3">
                <div className="h-3 w-3 animate-spin rounded-full border-2 border-zinc-700 border-t-indigo-400" />
                <span className="text-[11px] text-zinc-500">Loading...</span>
              </div>
            ) : isError ? (
              <div className="ml-5 border-l border-white/[0.06] py-2 pl-3">
                <span className="text-[11px] text-rose-400">
                  Failed to load requests
                </span>
              </div>
            ) : hasRequests ? (
              <div className="ml-4 mt-0.5 space-y-0.5 border-l border-white/[0.07] pl-2.5 pb-1">
                {filteredRequests.map((request) => {
                  const methodStyle = getMethodStyle(request.method);
                  const isActiveRequest = activeTab?.requestId === request.id;

                  return (
                    <div
                      key={request.id}
                      onClick={() =>
                        openRequestTab({
                          ...request,
                          collectionId: collection.id,
                          workspaceId: collection.workspaceId,
                        })
                      }
                      className={cn(
                        "group/request flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 transition-colors",
                        isActiveRequest
                          ? "bg-indigo-500/15 text-white ring-1 ring-indigo-500/25"
                          : "text-zinc-300 hover:bg-white/[0.04]",
                      )}
                    >
                      <span
                        className={cn(
                          "w-11 shrink-0 font-mono text-[9.5px] font-bold tracking-tight",
                          methodStyle.text,
                        )}
                      >
                        {request.method}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium">
                          {request.name || request.url}
                        </p>
                      </div>

                      <div className="opacity-0 transition-opacity group-hover/request:opacity-100">
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            onClick={(e) => e.stopPropagation()}
                            className="flex h-5 w-5 items-center justify-center rounded text-zinc-500 hover:bg-white/[0.08] hover:text-zinc-200"
                          >
                            <EllipsisVertical className="h-3 w-3" />
                          </DropdownMenuTrigger>

                          <DropdownMenuContent
                            align="end"
                            className="w-36 border-white/[0.08] bg-[#11151f]"
                          >
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation();
                                setRenamingRequest({
                                  id: request.id,
                                  name: request.name,
                                });
                                setRenameInput(request.name);
                              }}
                              className="cursor-pointer text-xs"
                            >
                              <Edit className="mr-2 h-3.5 w-3.5 text-sky-400" />
                              Rename
                            </DropdownMenuItem>

                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleDuplicateRequest(request.id);
                              }}
                              className="cursor-pointer text-xs"
                            >
                              <Copy className="mr-2 h-3.5 w-3.5 text-zinc-400" />
                              Duplicate
                            </DropdownMenuItem>

                            <DropdownMenuSeparator className="bg-white/[0.06]" />

                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeletingRequest({
                                  id: request.id,
                                  name: request.name,
                                });
                              }}
                              className="cursor-pointer text-xs text-rose-400 focus:bg-rose-500/10 focus:text-rose-300"
                            >
                              <Trash className="mr-2 h-3.5 w-3.5" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="ml-5 border-l border-white/[0.06] py-1.5 pl-3">
                <button
                  type="button"
                  onClick={() => setIsAddRequestOpen(true)}
                  className="text-[11px] text-zinc-600 transition-colors hover:text-indigo-400"
                >
                  + Add first request
                </button>
              </div>
            )}
          </CollapsibleContent>
        </div>
      </Collapsible>

      <EditCollectionModal
        isModalOpen={isEditOpen}
        setIsModalOpen={setIsEditOpen}
        collectionId={collection.id}
        initialName={collection.name}
      />

      <DeleteCollectionModal
        isModalOpen={isDeleteOpen}
        setIsModalOpen={setIsDeleteOpen}
        collectionId={collection.id}
      />

      <SaveRequestToCollectionModal
        isModalOpen={isAddRequestOpen}
        setIsModalOpen={setIsAddRequestOpen}
        collectionId={collection.id}
        initialName="New Request"
      />

      <CollectionRunnerModal
        collectionName={collection.name}
        requests={requestData || []}
        isOpen={isRunnerOpen}
        onClose={() => setIsRunnerOpen(false)}
      />

      {/* Rename Request Modal */}
      <Modal
        title="Rename Request"
        description="Give this saved request a new name."
        isOpen={!!renamingRequest}
        onClose={() => setRenamingRequest(null)}
        onSubmit={handleConfirmRename}
        submitText={isRenamingReq ? "Saving..." : "Save"}
        submitDisabled={isRenamingReq}
      >
        <Input
          value={renameInput}
          onChange={(e) => setRenameInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !isRenamingReq) {
              e.preventDefault();
              void handleConfirmRename();
            }
          }}
          placeholder="Request name"
          autoFocus
          className="h-9 border-white/[0.08] bg-[#131722] text-sm text-zinc-100"
        />
      </Modal>

      {/* Delete Request Modal */}
      <Modal
        title="Delete Request"
        description={`Are you sure you want to permanently delete "${deletingRequest?.name || ""}"?`}
        isOpen={!!deletingRequest}
        onClose={() => setDeletingRequest(null)}
        onSubmit={handleConfirmDeleteRequest}
        submitText={isDeletingReq ? "Deleting..." : "Delete Request"}
        submitVariant="destructive"
        submitDisabled={isDeletingReq}
      >
        <p className="text-xs text-zinc-400">
          This will permanently delete the request and its run history. This
          action cannot be undone.
        </p>
      </Modal>
    </>
  );
};

export default CollectionFolder;
