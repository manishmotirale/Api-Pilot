"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  CornerDownLeft,
  Folder,
  Plus,
  Radio,
  Search,
  Terminal,
  UserPlus,
  Webhook,
} from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { useWorkspaceStore } from "../store";
import { useWorkspaceCollectionsWithRequests } from "@/modules/request/hooks/request";
import { useRequestPlaygroundStore } from "@/modules/request/store/useRequestStore";
import { getMethodStyle } from "@/modules/request/utils/method-styles";
import { cn } from "@/lib/utils";

const SearchBar = () => {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const { selectedWorkspace } = useWorkspaceStore();
  const { data: collections } = useWorkspaceCollectionsWithRequests(
    selectedWorkspace?.id,
  );
  const { openRequestTab, addTab, setImportCurlOpen } =
    useRequestPlaygroundStore();

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const allRequests = (collections || []).flatMap((col) =>
    col.requests.map((req) => ({
      ...req,
      collectionName: col.name,
      collectionId: col.id,
    })),
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-8 w-full items-center gap-2 rounded-lg border border-white/[0.08] bg-[#131722] px-3 text-left text-xs text-zinc-500 transition-colors hover:border-white/[0.14] hover:text-zinc-300"
      >
        <Search className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
        <span className="flex-1 truncate">
          Search endpoints, collections, actions...
        </span>
        <kbd className="hidden rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 sm:inline-block">
          ⌘K
        </kbd>
      </button>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        className="border border-white/[0.09] bg-[#0e1118] shadow-2xl shadow-black/70"
      >
        <div className="border-b border-white/[0.06] px-2 py-1.5">
          <CommandInput
            placeholder="Search saved requests or jump to an action..."
            className="h-9 text-xs text-zinc-100 placeholder:text-zinc-500"
          />
        </div>

        <CommandList className="max-h-[360px] p-1.5">
          <CommandEmpty className="py-10 text-center text-xs text-zinc-500">
            No matching requests or actions found.
          </CommandEmpty>

          {/* Saved Requests */}
          {allRequests.length > 0 && (
            <>
              <CommandGroup heading="Saved Requests">
                {allRequests.map((req) => {
                  const style = getMethodStyle(req.method);
                  return (
                    <CommandItem
                      key={req.id}
                      value={`${req.method} ${req.name} ${req.url} ${req.collectionName}`}
                      onSelect={() => {
                        openRequestTab({
                          ...req,
                          workspaceId: selectedWorkspace?.id,
                        });
                        router.push("/");
                        setOpen(false);
                      }}
                      className="cursor-pointer rounded-lg px-2.5 py-2 text-xs text-zinc-200"
                    >
                      <span
                        className={cn(
                          "w-12 shrink-0 font-mono text-[10px] font-bold",
                          style.text,
                        )}
                      >
                        {req.method}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-zinc-100">
                          {req.name}
                        </p>
                        <p className="truncate font-mono text-[10px] text-zinc-500">
                          {req.url}
                        </p>
                      </div>
                      <span className="flex shrink-0 items-center gap-1 rounded bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-zinc-400">
                        <Folder className="h-2.5 w-2.5 text-indigo-400" />
                        {req.collectionName}
                      </span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
              <CommandSeparator className="my-1.5 bg-white/[0.06]" />
            </>
          )}

          {/* Quick Actions */}
          <CommandGroup heading="Quick Actions">
            <CommandItem
              value="new http request tab create"
              onSelect={() => {
                addTab();
                router.push("/");
                setOpen(false);
              }}
              className="cursor-pointer rounded-lg px-2.5 py-2 text-xs text-zinc-200"
            >
              <Plus className="mr-2 h-3.5 w-3.5 text-indigo-400" />
              <span>New HTTP Request</span>
              <span className="ml-auto font-mono text-[10px] text-zinc-500">
                Ctrl+G
              </span>
            </CommandItem>

            <CommandItem
              value="import curl command paste request"
              onSelect={() => {
                router.push("/");
                setImportCurlOpen(true);
                setOpen(false);
              }}
              className="cursor-pointer rounded-lg px-2.5 py-2 text-xs text-zinc-200"
            >
              <Terminal className="mr-2 h-3.5 w-3.5 text-amber-400" />
              <span>Import cURL Command</span>
            </CommandItem>

            <CommandItem
              value="rest api client playground home"
              onSelect={() => {
                router.push("/");
                setOpen(false);
              }}
              className="cursor-pointer rounded-lg px-2.5 py-2 text-xs text-zinc-200"
            >
              <Webhook className="mr-2 h-3.5 w-3.5 text-emerald-400" />
              <span>Open REST API Client</span>
            </CommandItem>

            <CommandItem
              value="websocket realtime client test"
              onSelect={() => {
                router.push("/realtime");
                setOpen(false);
              }}
              className="cursor-pointer rounded-lg px-2.5 py-2 text-xs text-zinc-200"
            >
              <Radio className="mr-2 h-3.5 w-3.5 text-cyan-400" />
              <span>Open WebSocket Client</span>
            </CommandItem>

            {selectedWorkspace?.id && (
              <CommandItem
                value="invite team members workspace share"
                onSelect={() => {
                  router.push(`/workspace/${selectedWorkspace.id}/invites`);
                  setOpen(false);
                }}
                className="cursor-pointer rounded-lg px-2.5 py-2 text-xs text-zinc-200"
              >
                <UserPlus className="mr-2 h-3.5 w-3.5 text-violet-400" />
                <span>Invite Team Members</span>
              </CommandItem>
            )}
          </CommandGroup>
        </CommandList>

        <div className="flex items-center justify-between border-t border-white/[0.06] bg-[#0b0e14] px-3 py-2 text-[10px] text-zinc-500">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <ArrowUp className="h-3 w-3" />
              <ArrowDown className="h-3 w-3" />
              Navigate
            </span>
            <span className="flex items-center gap-1">
              <CornerDownLeft className="h-3 w-3" />
              Select
            </span>
          </div>
          <span>ESC to close</span>
        </div>
      </CommandDialog>
    </>
  );
};

export default SearchBar;
