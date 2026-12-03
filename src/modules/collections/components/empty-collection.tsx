"use client";

import { Archive, Plus, Upload } from "lucide-react";
import React from "react";
import { Button } from "@/components/ui/button";

interface EmptyCollectionsProps {
  onCreate?: () => void;
  onImport?: () => void;
}

const EmptyCollections = ({ onCreate, onImport }: EmptyCollectionsProps) => {
  return (
    <div className="flex h-full flex-1 items-center justify-center px-5 py-10">
      <div className="flex max-w-[230px] flex-col items-center text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.03]">
          <Archive className="h-5 w-5 text-zinc-500" />
        </div>

        <h3 className="text-xs font-semibold text-zinc-200">
          No collections yet
        </h3>

        <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
          Organize your API endpoints into collections or import an existing
          Postman JSON file.
        </p>

        <div className="mt-4 flex w-full flex-col gap-2">
          {onCreate && (
            <Button
              type="button"
              size="sm"
              onClick={onCreate}
              className="h-8 w-full gap-1.5 bg-indigo-600 text-xs font-medium text-white hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" />
              New Collection
            </Button>
          )}

          {onImport && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onImport}
              className="h-8 w-full gap-1.5 border-white/[0.08] bg-white/[0.02] text-xs text-zinc-300 hover:bg-white/[0.06] hover:text-white"
            >
              <Upload className="h-3.5 w-3.5" />
              Import JSON
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmptyCollections;
