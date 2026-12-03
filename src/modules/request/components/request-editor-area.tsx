"use client";

import React, { useMemo } from "react";
import { RequestAuth, RequestTab } from "../store/useRequestStore";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import KeyValueFormEditor, { KeyValueItem } from "./key-value-form";
import BodyEditor from "./body-editor";
import AuthEditor from "./auth-editor";
import TestsEditor from "./tests-editor";
import { parseKeyValueEntries } from "../utils/method-styles";
import type { RequestAssertion } from "../utils/assertions";

interface Props {
  tab: RequestTab;
  updateTab: (id: string, data: Partial<RequestTab>) => void;
}

const HEADER_PRESETS = [
  { key: "Content-Type", value: "application/json" },
  { key: "Accept", value: "application/json" },
  { key: "Cache-Control", value: "no-cache" },
];

const RequestEditorArea = ({ tab, updateTab }: Props) => {
  const parametersData = useMemo(
    () => parseKeyValueEntries(tab.parameters),
    [tab.parameters],
  );

  const headersData = useMemo(
    () => parseKeyValueEntries(tab.headers),
    [tab.headers],
  );

  const activeParamsCount = parametersData.filter(
    (p) => p.enabled !== false && p.key.trim(),
  ).length;

  const activeHeadersCount = headersData.filter(
    (h) => h.enabled !== false && h.key.trim(),
  ).length;

  const hasAuth = !!tab.auth && tab.auth.type !== "none";
  const hasBody = !!tab.body?.trim();
  const activeTestsCount = (tab.assertions || []).filter((a) => a.enabled).length;

  const handleHeadersChange = (data: KeyValueItem[]) => {
    updateTab(tab.id, {
      headers: JSON.stringify(data),
    });
  };

  const handleParametersChange = (data: KeyValueItem[]) => {
    updateTab(tab.id, {
      parameters: JSON.stringify(data),
    });
  };

  const handleAuthChange = (auth: RequestAuth) => {
    updateTab(tab.id, { auth });
  };

  const handleAssertionsChange = (assertions: RequestAssertion[]) => {
    updateTab(tab.id, { assertions });
  };

  const handleBodyChange = (data: {
    contentType: "application/json" | "text/plain";
    body?: string;
  }) => {
    updateTab(tab.id, {
      body: data.body ?? "",
      bodyContentType: data.contentType,
    });
  };

  return (
    <Tabs
      defaultValue="parameters"
      className="flex w-full flex-col rounded-xl border border-white/[0.07] bg-[#0e1118]"
    >
      {/* Tab Navigation */}
      <div className="border-b border-white/[0.06] px-3 pt-1">
        <TabsList
          variant="line"
          className="h-9 w-full justify-start gap-1 rounded-none bg-transparent p-0"
        >
          <TabsTrigger
            value="parameters"
            className="flex-none rounded-none border-b-2 border-transparent px-3 py-2 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-200 data-active:border-indigo-500 data-active:bg-transparent data-active:text-white after:hidden"
          >
            <span>Params</span>
            {activeParamsCount > 0 && (
              <span className="ml-1.5 rounded-full bg-indigo-500/20 px-1.5 py-0.2 text-[10px] font-semibold text-indigo-300">
                {activeParamsCount}
              </span>
            )}
          </TabsTrigger>

          <TabsTrigger
            value="headers"
            className="flex-none rounded-none border-b-2 border-transparent px-3 py-2 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-200 data-active:border-indigo-500 data-active:bg-transparent data-active:text-white after:hidden"
          >
            <span>Headers</span>
            {activeHeadersCount > 0 && (
              <span className="ml-1.5 rounded-full bg-indigo-500/20 px-1.5 py-0.2 text-[10px] font-semibold text-indigo-300">
                {activeHeadersCount}
              </span>
            )}
          </TabsTrigger>

          <TabsTrigger
            value="auth"
            className="flex-none rounded-none border-b-2 border-transparent px-3 py-2 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-200 data-active:border-indigo-500 data-active:bg-transparent data-active:text-white after:hidden"
          >
            <span>Auth</span>
            {hasAuth && (
              <span className="ml-1.5 h-1.5 w-1.5 rounded-full bg-emerald-400" />
            )}
          </TabsTrigger>

          <TabsTrigger
            value="body"
            className="flex-none rounded-none border-b-2 border-transparent px-3 py-2 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-200 data-active:border-indigo-500 data-active:bg-transparent data-active:text-white after:hidden"
          >
            <span>Body</span>
            {hasBody && (
              <span className="ml-1.5 h-1.5 w-1.5 rounded-full bg-indigo-400" />
            )}
          </TabsTrigger>

          <TabsTrigger
            value="tests"
            className="flex-none rounded-none border-b-2 border-transparent px-3 py-2 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-200 data-active:border-indigo-500 data-active:bg-transparent data-active:text-white after:hidden"
          >
            <span>Tests</span>
            {activeTestsCount > 0 && (
              <span className="ml-1.5 rounded-full bg-emerald-500/20 px-1.5 py-0.2 text-[10px] font-semibold text-emerald-300">
                {activeTestsCount}
              </span>
            )}
          </TabsTrigger>
        </TabsList>
      </div>

      {/* Tab Content */}
      <div className="p-3.5">
        <TabsContent value="parameters" className="mt-0">
          <KeyValueFormEditor
            key={`params-${tab.id}`}
            title="Query Parameters"
            initialData={parametersData}
            onSubmit={handleParametersChange}
            placeholder={{
              key: "param_name",
              value: "value",
            }}
          />
        </TabsContent>

        <TabsContent value="headers" className="mt-0">
          <KeyValueFormEditor
            key={`headers-${tab.id}`}
            title="HTTP Headers"
            initialData={headersData}
            onSubmit={handleHeadersChange}
            presets={HEADER_PRESETS}
            placeholder={{
              key: "Header-Name",
              value: "Header value",
            }}
          />
        </TabsContent>

        <TabsContent value="auth" className="mt-0">
          <AuthEditor auth={tab.auth} onChange={handleAuthChange} />
        </TabsContent>

        <TabsContent value="body" className="mt-0">
          <BodyEditor
            key={`body-${tab.id}`}
            initialData={{
              contentType: tab.bodyContentType || "application/json",
              body: tab.body || "",
            }}
            onSubmit={handleBodyChange}
          />
        </TabsContent>

        <TabsContent value="tests" className="mt-0">
          <TestsEditor tab={tab} onChange={handleAssertionsChange} />
        </TabsContent>
      </div>
    </Tabs>
  );
};

export default RequestEditorArea;
