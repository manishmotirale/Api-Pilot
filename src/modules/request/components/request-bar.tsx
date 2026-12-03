"use client";

import React from "react";
import { RequestTab, useRequestPlaygroundStore } from "../store/useRequestStore";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, Save, Send } from "lucide-react";
import { useRunRequest } from "../hooks/request";
import { toast } from "sonner";
import { REST_METHOD } from "../../../../prisma/generated/enums";
import { getMethodStyle } from "../utils/method-styles";
import { isCurlCommand, parseCurlCommand } from "../utils/curl-parser";
import { cn } from "@/lib/utils";

interface Props {
  tab: RequestTab;
  updateTab: (id: string, data: Partial<RequestTab>) => void;
  onSaveRequest?: () => void;
  isSaving?: boolean;
}

const RequestBar = ({ tab, updateTab, onSaveRequest, isSaving }: Props) => {
  const { mutateAsync, isPending } = useRunRequest(tab?.requestId);
  const running = useRequestPlaygroundStore((s) => s.runningTabIds[tab.id]);

  const isBusy = isPending || running;
  const methodStyle = getMethodStyle(tab.method);

  const onSendRequest = async () => {
    if (!tab.url?.trim()) {
      toast.error("Please enter a request URL");
      return;
    }

    try {
      const res = await mutateAsync(tab.id);
      if (res?.result?.error) {
        toast.error(res.result.error);
      }
    } catch (error) {
      console.error("Failed to send request:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to send request",
      );
    }
  };

  return (
    <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center">
      {/* Unified Method + URL Input Group */}
      <div className="flex flex-1 items-center overflow-hidden rounded-lg border border-white/[0.09] bg-[#0e1118] transition-all focus-within:border-indigo-500/50 focus-within:ring-2 focus-within:ring-indigo-500/15">
        <Select
          value={tab.method}
          onValueChange={(value) =>
            updateTab(tab.id, {
              method: (value as REST_METHOD) || REST_METHOD.GET,
            })
          }
        >
          <SelectTrigger
            className={cn(
              "h-10 w-[106px] shrink-0 rounded-none border-0 border-r border-white/[0.08] bg-white/[0.02] px-3 font-mono text-xs font-bold tracking-wide shadow-none focus-visible:ring-0",
              methodStyle.text,
            )}
          >
            <SelectValue />
          </SelectTrigger>

          <SelectContent className="border-white/[0.08] bg-[#11151f]">
            <SelectGroup>
              {Object.values(REST_METHOD).map((method) => {
                const style = getMethodStyle(method);
                return (
                  <SelectItem
                    key={method}
                    value={method}
                    className={cn("font-mono text-xs font-bold", style.text)}
                  >
                    {method}
                  </SelectItem>
                );
              })}
            </SelectGroup>
          </SelectContent>
        </Select>

        <Input
          value={tab.url || ""}
          onChange={(e) => {
            const val = e.target.value;
            if (isCurlCommand(val)) {
              try {
                const parsed = parseCurlCommand(val);
                updateTab(tab.id, {
                  title: parsed.name,
                  method: parsed.method,
                  url: parsed.url,
                  headers: JSON.stringify(parsed.headers),
                  parameters: JSON.stringify(parsed.parameters),
                  body: parsed.body,
                  bodyContentType: parsed.bodyContentType,
                  auth: parsed.auth,
                });
                toast.success("cURL command parsed into request!");
                return;
              } catch {
                // fall through and keep raw value if incomplete
              }
            }
            updateTab(tab.id, {
              url: val,
            });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !isBusy && tab.url?.trim()) {
              e.preventDefault();
              onSendRequest();
            }
          }}
          placeholder="https://api.example.com/v1/users, {{BASE_URL}}/users, or paste a cURL command"
          className="h-10 flex-1 rounded-none border-0 bg-transparent px-3 font-mono text-xs text-zinc-100 shadow-none placeholder:text-zinc-600 focus-visible:ring-0 sm:text-[13px]"
        />
      </div>

      {/* Action Buttons */}
      <div className="flex shrink-0 items-center gap-2">
        {onSaveRequest && (
          <Button
            type="button"
            variant="outline"
            onClick={onSaveRequest}
            disabled={isSaving}
            title="Save request (Ctrl+S)"
            className="h-10 gap-1.5 rounded-lg border-white/[0.09] bg-[#0e1118] px-3.5 text-xs font-medium text-zinc-300 hover:border-white/[0.16] hover:bg-white/[0.05] hover:text-white"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5 text-zinc-400" />
            )}
            <span>Save</span>
            {tab.unsavedChanges && (
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            )}
          </Button>
        )}

        <Button
          type="button"
          onClick={onSendRequest}
          disabled={isBusy || !tab.url?.trim()}
          className="h-10 min-w-[96px] gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 transition-all hover:bg-indigo-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isBusy ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Sending</span>
            </>
          ) : (
            <>
              <Send className="h-3.5 w-3.5" />
              <span>Send</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

export default RequestBar;
