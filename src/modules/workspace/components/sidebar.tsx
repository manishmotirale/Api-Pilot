"use client";

import { Button } from "@/components/ui/button";
import {
  Archive,
  Braces,
  Check,
  Clock,
  Code,
  Copy,
  Link as LinkIcon,
  Loader2,
  Plus,
  Search,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import CollectionFolder from "@/modules/collections/components/collection-folder";
import { useCollections } from "@/modules/collections/hooks/collection";
import EmptyCollections from "@/modules/collections/components/empty-collection";
import CreateCollection from "@/modules/collections/components/create-collection";
import ImportCollectionModal from "@/modules/collections/components/import-collection-modal";
import EnvironmentsPanel from "@/modules/environments/components/environments-panel";
import AiCopilotPanel from "@/modules/ai/components/ai-copilot-panel";
import { useEnvironmentStore } from "@/modules/environments/store/useEnvironmentStore";
import { useRequestPlaygroundStore } from "@/modules/request/store/useRequestStore";
import {
  useClearWorkspaceHistory,
  useWorkspaceCollectionsWithRequests,
  useWorkspaceRequestHistory,
} from "@/modules/request/hooks/request";
import { getMethodStyle } from "@/modules/request/utils/method-styles";
import {
  CodeLanguage,
  generateCodeSnippet,
} from "@/modules/request/utils/code-generator";
import {
  useGenerateWorkspaceInvite,
  useWorkspaceMembers,
} from "@/modules/invites/hooks/invite";
import { cn } from "@/lib/utils";

interface Props {
  currentWorkspace: {
    id: string;
    name: string;
  };
}

type SidebarTab =
  | "Collections"
  | "AI"
  | "Environments"
  | "History"
  | "Code"
  | "Share";

const CODE_LANGUAGES: { id: CodeLanguage; label: string }[] = [
  { id: "curl", label: "cURL" },
  { id: "fetch", label: "Fetch" },
  { id: "axios", label: "Axios" },
  { id: "python", label: "Python" },
  { id: "go", label: "Go" },
];

const TabbedSidebar = ({ currentWorkspace }: Props) => {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<SidebarTab>("Collections");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [codeLang, setCodeLang] = useState<CodeLanguage>("curl");
  const [copiedCode, setCopiedCode] = useState(false);
  const [generatedInvite, setGeneratedInvite] = useState<string | null>(null);

  const {
    data: collections,
    isLoading,
    isError,
  } = useCollections(currentWorkspace?.id);

  const { data: fullCollections } = useWorkspaceCollectionsWithRequests(
    currentWorkspace?.id,
  );
  const { data: dbHistory } = useWorkspaceRequestHistory(currentWorkspace?.id);
  const { mutateAsync: clearDbHistory, isPending: isClearingHistory } =
    useClearWorkspaceHistory(currentWorkspace?.id);
  const { data: members, isLoading: isLoadingMembers } = useWorkspaceMembers(
    currentWorkspace?.id,
  );
  const { mutateAsync: generateInvite, isPending: isGeneratingInvite } =
    useGenerateWorkspaceInvite(currentWorkspace.id);

  const {
    tabs,
    activeTabId,
    localHistory,
    clearLocalHistory,
    addTab,
    openRequestTab,
  } = useRequestPlaygroundStore();
  const activeEnvVars = useEnvironmentStore((s) => s.activeVariables);

  const activeRequestTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  const sidebarItems: Array<{ icon: typeof Archive; label: SidebarTab }> = [
    { icon: Archive, label: "Collections" },
    { icon: Sparkles, label: "AI" },
    { icon: Braces, label: "Environments" },
    { icon: Clock, label: "History" },
    { icon: Code, label: "Code" },
    { icon: Share2, label: "Share" },
  ];

  // Match collections by collection name OR any request name/url inside it
  const filteredCollections = useMemo(() => {
    if (!collections) return [];
    const query = searchTerm.trim().toLowerCase();
    if (!query) return collections;

    const fullMap = new Map(
      (fullCollections || []).map((c) => [c.id, c.requests]),
    );

    return collections.filter((col) => {
      if (col.name.toLowerCase().includes(query)) return true;
      const reqs = fullMap.get(col.id) || [];
      return reqs.some(
        (r) =>
          r.name.toLowerCase().includes(query) ||
          r.url.toLowerCase().includes(query) ||
          r.method.toLowerCase().includes(query),
      );
    });
  }, [collections, fullCollections, searchTerm]);

  // Combined real request history (session + DB)
  const combinedHistory = useMemo(() => {
    const items: Array<{
      id: string;
      requestId?: string;
      name: string;
      method: string;
      url: string;
      headers?: unknown;
      parameters?: unknown;
      body?: unknown;
      collectionId?: string;
      status: number;
      statusText: string;
      duration: number;
      timestamp: Date;
    }> = [];

    for (const local of localHistory) {
      items.push({
        ...local,
        timestamp: new Date(local.timestamp),
      });
    }

    for (const run of dbHistory || []) {
      const ts = new Date(run.createdAt);
      // Avoid near-duplicate entries already in localHistory
      const duplicate = items.some(
        (i) =>
          i.requestId === run.requestId &&
          Math.abs(i.timestamp.getTime() - ts.getTime()) < 5000,
      );
      if (!duplicate && run.request) {
        items.push({
          id: run.id,
          requestId: run.request.id,
          collectionId: run.request.collectionId,
          name: run.request.name,
          method: run.request.method,
          url: run.request.url,
          headers: run.request.headers,
          parameters: run.request.parameters,
          body: run.request.body,
          status: run.status,
          statusText: run.statusText || "",
          duration: run.durationMs || 0,
          timestamp: ts,
        });
      }
    }

    return items.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }, [localHistory, dbHistory]);

  const codeSnippet = useMemo(() => {
    if (!activeRequestTab) return "// Open a request tab to generate code";
    return generateCodeSnippet(activeRequestTab, codeLang, activeEnvVars);
  }, [activeRequestTab, codeLang, activeEnvVars]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(codeSnippet);
      setCopiedCode(true);
      toast.success("Code snippet copied");
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      toast.error("Failed to copy snippet");
    }
  };

  const handleClearAllHistory = async () => {
    clearLocalHistory();
    try {
      await clearDbHistory();
      toast.success("History cleared");
    } catch {
      toast.info("Session history cleared");
    }
  };

  const handleQuickInvite = async () => {
    try {
      const inviteUrl = await generateInvite();
      const token = inviteUrl.split("/invite/")[1];
      const fullUrl = token
        ? `${window.location.origin}/invite/${token}`
        : inviteUrl;
      setGeneratedInvite(fullUrl);
      await navigator.clipboard.writeText(fullUrl).catch(() => {});
      toast.success("Invite link generated & copied!");
    } catch {
      toast.error("Failed to generate invite link");
    }
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "Collections":
        if (isLoading) {
          return (
            <div className="flex h-full w-full items-center justify-center bg-[#0b0e14]">
              <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
            </div>
          );
        }

        if (isError) {
          return (
            <div className="flex h-full w-full flex-col items-center justify-center bg-[#0b0e14] px-6 text-center">
              <Archive className="mb-2 h-6 w-6 text-rose-400" />
              <p className="text-xs font-medium text-zinc-300">
                Failed to load collections
              </p>
              <p className="mt-1 text-[11px] text-zinc-500">
                Refresh or switch workspaces to retry.
              </p>
            </div>
          );
        }

        return (
          <div className="flex h-full min-h-0 flex-col bg-[#0b0e14] text-zinc-100">
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-white/[0.06] px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-1.5">
                <span
                  className="max-w-[125px] truncate text-xs text-zinc-500"
                  title={currentWorkspace.name}
                >
                  {currentWorkspace.name}
                </span>
                <span className="text-zinc-700">/</span>
                <span className="text-xs font-semibold text-zinc-200">
                  Collections
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(true)}
                  title="Import collection JSON"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-200"
                >
                  <Upload className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(true)}
                  title="New collection"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-indigo-500/15 hover:text-indigo-300"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Search */}
            <div className="shrink-0 border-b border-white/[0.06] p-2.5">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Filter collections & requests..."
                  className="h-8 w-full rounded-lg border border-white/[0.07] bg-[#131722] pl-8 pr-3 text-xs text-zinc-200 outline-none placeholder:text-zinc-600 focus:border-indigo-500/50"
                />
              </div>
            </div>

            {/* Collections List */}
            <div className="min-h-0 flex-1 overflow-y-auto">
              {filteredCollections.length > 0 ? (
                <div className="space-y-0.5 p-2">
                  {filteredCollections.map((collection) => (
                    <CollectionFolder
                      key={collection.id}
                      collection={collection}
                      searchQuery={searchTerm}
                    />
                  ))}
                </div>
              ) : searchTerm.trim() ? (
                <div className="flex h-full min-h-[180px] flex-col items-center justify-center px-6 text-center">
                  <Search className="mb-2 h-5 w-5 text-zinc-600" />
                  <p className="text-xs font-medium text-zinc-400">
                    No matching items
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-600">
                    Try a different collection or endpoint name.
                  </p>
                </div>
              ) : (
                <EmptyCollections
                  onCreate={() => setIsCreateModalOpen(true)}
                  onImport={() => setIsImportModalOpen(true)}
                />
              )}
            </div>
          </div>
        );

      case "AI":
        return <AiCopilotPanel workspaceName={currentWorkspace.name} />;

      case "Environments":
        return <EnvironmentsPanel workspaceId={currentWorkspace.id} />;

      case "History":
        return (
          <div className="flex h-full min-h-0 flex-col bg-[#0b0e14]">
            <div className="flex shrink-0 items-center justify-between border-b border-white/[0.06] px-3.5 py-2.5">
              <span className="text-xs font-semibold text-zinc-200">
                Request History
              </span>
              {combinedHistory.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAllHistory}
                  disabled={isClearingHistory}
                  title="Clear history"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              {combinedHistory.length === 0 ? (
                <div className="flex h-full min-h-[200px] flex-col items-center justify-center px-4 text-center">
                  <Clock className="mb-2 h-6 w-6 text-zinc-600" />
                  <p className="text-xs font-medium text-zinc-400">
                    No history yet
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-600">
                    Requests you send will be logged here for quick replay.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {combinedHistory.map((item) => {
                    const style = getMethodStyle(item.method);
                    const statusColor =
                      item.status >= 200 && item.status < 300
                        ? "text-emerald-400"
                        : item.status >= 400
                          ? "text-rose-400"
                          : "text-amber-400";

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (item.requestId) {
                            openRequestTab({
                              id: item.requestId,
                              name: item.name,
                              method: item.method,
                              url: item.url,
                              headers: item.headers,
                              parameters: item.parameters,
                              body: item.body,
                              collectionId: item.collectionId,
                            });
                          } else {
                            addTab({
                              title: item.name,
                              method: item.method,
                              url: item.url,
                              headers:
                                typeof item.headers === "string"
                                  ? item.headers
                                  : "[]",
                              parameters:
                                typeof item.parameters === "string"
                                  ? item.parameters
                                  : "[]",
                              body:
                                typeof item.body === "string" ? item.body : "",
                            });
                          }
                        }}
                        className="flex w-full flex-col gap-1 rounded-lg border border-transparent px-2.5 py-2 text-left transition-colors hover:border-white/[0.06] hover:bg-white/[0.03]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={cn(
                              "font-mono text-[10px] font-bold",
                              style.text,
                            )}
                          >
                            {item.method}
                          </span>
                          <div className="flex items-center gap-1.5 font-mono text-[10px]">
                            <span className={statusColor}>
                              {item.status || "ERR"}
                            </span>
                            <span className="text-zinc-600">
                              {item.duration}ms
                            </span>
                          </div>
                        </div>
                        <p className="truncate font-mono text-[11px] text-zinc-300">
                          {item.url}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );

      case "Code":
        return (
          <div className="flex h-full min-h-0 flex-col bg-[#0b0e14]">
            <div className="flex shrink-0 items-center justify-between border-b border-white/[0.06] px-3.5 py-2.5">
              <span className="text-xs font-semibold text-zinc-200">
                Code Snippet
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleCopyCode}
                className="h-7 gap-1 px-2 text-[11px] text-zinc-400 hover:bg-white/[0.06] hover:text-white"
              >
                {copiedCode ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                {copiedCode ? "Copied" : "Copy"}
              </Button>
            </div>

            {/* Language Selector Pills */}
            <div className="flex shrink-0 flex-wrap gap-1 border-b border-white/[0.06] p-2.5">
              {CODE_LANGUAGES.map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setCodeLang(lang.id)}
                  className={cn(
                    "rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                    codeLang === lang.id
                      ? "bg-indigo-600 text-white"
                      : "bg-white/[0.04] text-zinc-400 hover:bg-white/[0.08] hover:text-zinc-200",
                  )}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            <div className="min-h-0 flex-1 overflow-auto p-3">
              <pre className="whitespace-pre-wrap break-all rounded-lg border border-white/[0.06] bg-[#090b10] p-3 font-mono text-[11px] leading-relaxed text-zinc-300">
                {codeSnippet}
              </pre>
            </div>
          </div>
        );

      case "Share":
        return (
          <div className="flex h-full min-h-0 flex-col bg-[#0b0e14]">
            <div className="flex shrink-0 items-center justify-between border-b border-white/[0.06] px-3.5 py-2.5">
              <span className="text-xs font-semibold text-zinc-200">
                Team & Sharing
              </span>
              <button
                type="button"
                onClick={() =>
                  router.push(`/workspace/${currentWorkspace.id}/invites`)
                }
                className="text-[11px] text-indigo-400 hover:text-indigo-300"
              >
                Full page
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3.5">
              {/* Quick invite generator */}
              <div className="space-y-2.5 rounded-lg border border-white/[0.07] bg-[#0e1118] p-3">
                <p className="text-xs font-medium text-zinc-200">
                  Invite Collaborators
                </p>
                <p className="text-[11px] leading-relaxed text-zinc-500">
                  Generate a 7-day invite link to share{" "}
                  <span className="text-zinc-300">{currentWorkspace.name}</span>.
                </p>

                <Button
                  type="button"
                  size="sm"
                  onClick={handleQuickInvite}
                  disabled={isGeneratingInvite}
                  className="h-8 w-full gap-1.5 bg-indigo-600 text-xs text-white hover:bg-indigo-500"
                >
                  {isGeneratingInvite ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <LinkIcon className="h-3.5 w-3.5" />
                  )}
                  Generate & Copy Link
                </Button>

                {generatedInvite && (
                  <div className="flex items-center gap-1.5 rounded-md border border-white/[0.07] bg-[#090b10] px-2 py-1.5">
                    <input
                      readOnly
                      value={generatedInvite}
                      onClick={(e) => e.currentTarget.select()}
                      className="min-w-0 flex-1 bg-transparent font-mono text-[10px] text-zinc-300 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(generatedInvite);
                        toast.success("Invite link copied");
                      }}
                      className="text-zinc-400 hover:text-white"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>

              {/* Members list */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                    <Users className="h-3 w-3" />
                    Members ({members?.length ?? 0})
                  </span>
                </div>

                {isLoadingMembers ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {(members || []).map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center gap-2.5 rounded-lg border border-white/[0.05] bg-white/[0.02] px-2.5 py-2"
                      >
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-500/15 text-[11px] font-semibold text-indigo-300">
                          {(member.user.name || member.user.email || "U")
                            .charAt(0)
                            .toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-zinc-200">
                            {member.user.name}
                          </p>
                          <p className="truncate text-[10px] text-zinc-500">
                            {member.user.email}
                          </p>
                        </div>
                        <span className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[9px] font-semibold uppercase text-zinc-400">
                          {member.role}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex h-full min-h-0 w-full bg-[#0b0e14]">
      {/* Vertical Icon Rail */}
      <div className="flex w-11 shrink-0 flex-col items-center gap-1.5 border-r border-white/[0.06] bg-[#080a0f] py-2.5">
        {sidebarItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.label;

          return (
            <button
              key={item.label}
              type="button"
              onClick={() => setActiveTab(item.label)}
              title={item.label}
              className={cn(
                "relative flex h-8 w-8 items-center justify-center rounded-lg transition-colors",
                isActive
                  ? "bg-indigo-500/15 text-indigo-400"
                  : "text-zinc-500 hover:bg-white/[0.05] hover:text-zinc-200",
              )}
            >
              {isActive && (
                <span className="absolute -left-[6px] h-4 w-0.5 rounded-full bg-indigo-500" />
              )}
              <Icon className="h-4 w-4" />
            </button>
          );
        })}
      </div>

      {/* Main Sidebar Panel */}
      <div className="min-w-0 flex-1 overflow-hidden">{renderTabContent()}</div>

      <CreateCollection
        workspaceId={currentWorkspace.id}
        isModalOpen={isCreateModalOpen}
        setIsModalOpen={setIsCreateModalOpen}
      />

      <ImportCollectionModal
        workspaceId={currentWorkspace.id}
        isModalOpen={isImportModalOpen}
        setIsModalOpen={setIsImportModalOpen}
      />
    </div>
  );
};

export default TabbedSidebar;
