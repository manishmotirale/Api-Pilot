"use client";

import { useRequestPlaygroundStore } from "../store/useRequestStore";
import RequestBar from "./request-bar";
import RequestEditorArea from "./request-editor-area";
import ResponseViewer from "./response-viewer";

interface RequestEditorProps {
  onSaveRequest?: () => void;
  isSaving?: boolean;
}

export default function RequestEditor({
  onSaveRequest,
  isSaving,
}: RequestEditorProps) {
  const {
    tabs,
    activeTabId,
    updateTab,
    responsesByTab,
    previousResponsesByTab,
    runningTabIds,
  } = useRequestPlaygroundStore();

  const activeTab = tabs.find((tab) => tab.id === activeTabId) || tabs[0];

  if (!activeTab) {
    return null;
  }

  const tabResponse = responsesByTab[activeTab.id] ?? null;
  const previousResponse = previousResponsesByTab[activeTab.id] ?? null;
  const isTabRunning = !!runningTabIds[activeTab.id];

  return (
    <div className="flex min-h-full w-full flex-col gap-3.5 p-4">
      {/* Request URL + Method + Save + Send */}
      <RequestBar
        tab={activeTab}
        updateTab={updateTab}
        onSaveRequest={onSaveRequest}
        isSaving={isSaving}
      />

      {/* Request Builder Tabs */}
      <RequestEditorArea tab={activeTab} updateTab={updateTab} />

      {/* Response Panel */}
      <div className="flex-1">
        <ResponseViewer
          tab={activeTab}
          responseData={tabResponse}
          previousResponse={previousResponse}
          isLoading={isTabRunning}
        />
      </div>
    </div>
  );
}
