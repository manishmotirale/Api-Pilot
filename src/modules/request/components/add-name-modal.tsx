"use client";

import Modal from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSuggestRequestName } from "@/modules/ai/hooks/ai-suggestion";
import { useWorkspaceStore } from "@/modules/layout/store";
import { Loader2, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useRequestPlaygroundStore } from "../store/useRequestStore";

interface AddNameModalProps {
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
  tabId: string;
}

interface Suggestion {
  name: string;
  reasoning: string;
}

const AddNameForm = ({
  isModalOpen,
  setIsModalOpen,
  tabId,
}: AddNameModalProps) => {
  const { updateTab, tabs, markUnsaved } = useRequestPlaygroundStore();
  const { selectedWorkspace } = useWorkspaceStore();
  const { mutateAsync, isPending } = useSuggestRequestName();

  const tab = tabs.find((t) => t.id === tabId);

  const [name, setName] = useState(() => tab?.title || "");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);

  const handleSubmit = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error("Request name cannot be empty");
      return;
    }
    if (!tab) {
      toast.error("Request not found");
      return;
    }

    updateTab(tabId, { title: trimmedName });
    markUnsaved(tabId, true);
    toast.success("Request renamed");
    setSuggestions([]);
    setIsModalOpen(false);
  };

  const handleGenerateSuggestions = async () => {
    if (!tab) {
      toast.error("Request not found");
      return;
    }

    try {
      const result = await mutateAsync({
        workspaceName: selectedWorkspace?.name || "API Workspace",
        method:
          (tab.method as "GET" | "POST" | "PUT" | "PATCH" | "DELETE") || "GET",
        url: tab.url || "",
        description: `Request for ${tab.url || "endpoint"}`,
      });

      if (!result.suggestions || result.suggestions.length === 0) {
        toast.error("No name suggestions were generated");
        return;
      }

      setSuggestions(result.suggestions);
      setName(result.suggestions[0].name);
    } catch (error) {
      console.error("Failed to generate name suggestions:", error);
    }
  };

  return (
    <Modal
      title="Rename Request"
      description="Update the display name for this request tab."
      isOpen={isModalOpen}
      onClose={() => setIsModalOpen(false)}
      onSubmit={handleSubmit}
      submitText="Save Name"
      submitVariant="default"
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <Input
            className="h-9 flex-1 border-white/[0.08] bg-[#131722] text-sm text-white placeholder:text-zinc-500 focus-visible:ring-indigo-500/40"
            placeholder="e.g. Get User Profile"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !isPending) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            disabled={isPending}
            autoFocus
          />

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleGenerateSuggestions}
            disabled={isPending || !tab}
            title="Suggest names with AI"
            className="h-9 w-9 shrink-0 border-white/[0.08] bg-[#131722] text-indigo-400 hover:border-indigo-500/40 hover:bg-indigo-500/10"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
          </Button>
        </div>

        {suggestions.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              AI Suggestions
            </p>

            {suggestions.map((suggestion, index) => (
              <button
                type="button"
                key={`${suggestion.name}-${index}`}
                onClick={() => setName(suggestion.name)}
                className="flex w-full flex-col items-start gap-0.5 rounded-lg border border-white/[0.07] bg-[#0b0e14] p-2.5 text-left transition-colors hover:border-indigo-500/40 hover:bg-indigo-500/[0.06]"
              >
                <span className="text-xs font-medium text-zinc-100">
                  {suggestion.name}
                </span>
                <span className="text-[11px] leading-relaxed text-zinc-500">
                  {suggestion.reasoning}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
};

const AddNameModal = (props: AddNameModalProps) => {
  if (!props.isModalOpen) return null;
  return <AddNameForm key={props.tabId} {...props} />;
};

export default AddNameModal;
