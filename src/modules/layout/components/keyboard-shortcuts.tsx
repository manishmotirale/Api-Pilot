"use client";

import React, { useEffect, useState } from "react";
import {
  Command,
  Keyboard,
  Plus,
  Save,
  Search,
  Send,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const KeyboardShortcuts = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (event.key === "?" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((v) => !v);
      } else if (!isTyping && event.key === "?" && event.shiftKey) {
        event.preventDefault();
        setOpen((v) => !v);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const shortcuts = [
    {
      category: "Navigation",
      items: [
        {
          keys: ["Ctrl", "K"],
          description: "Open command palette & search endpoints",
          icon: Search,
        },
        {
          keys: ["Shift", "?"],
          description: "Toggle keyboard shortcuts",
          icon: Keyboard,
        },
      ],
    },
    {
      category: "Requests",
      items: [
        {
          keys: ["Enter"],
          description: "Send request (when URL input is focused)",
          icon: Send,
        },
        {
          keys: ["Ctrl", "S"],
          description: "Save current request to collection",
          icon: Save,
        },
        {
          keys: ["Ctrl", "G"],
          description: "Create new request tab",
          icon: Plus,
        },
        {
          keys: ["Ctrl", "Enter"],
          description: "Send WebSocket message in editor",
          icon: Command,
        },
      ],
    },
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Keyboard Shortcuts (Shift+?)"
        className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#131722] text-zinc-400 transition-colors hover:border-white/[0.15] hover:text-zinc-100"
      >
        <Keyboard className="h-3.5 w-3.5" />
      </button>

      <DialogContent className="sm:max-w-lg overflow-hidden border border-white/[0.08] bg-[#0e1118] p-0 shadow-2xl">
        <DialogHeader className="border-b border-white/[0.06] bg-[#0b0e14] px-5 py-4">
          <DialogTitle className="flex items-center gap-2.5 text-base font-semibold text-white">
            <Keyboard className="h-4 w-4 text-indigo-400" />
            Keyboard Shortcuts
          </DialogTitle>
          <DialogDescription className="text-xs text-zinc-400">
            Navigate and test APIs faster without leaving the keyboard.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[60vh] space-y-5 overflow-y-auto p-5">
          {shortcuts.map((section) => (
            <div key={section.category}>
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                {section.category}
              </h3>

              <div className="space-y-1.5">
                {section.items.map((item) => (
                  <div
                    key={item.description}
                    className="flex items-center justify-between rounded-lg border border-white/[0.05] bg-[#0b0e14] px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <item.icon className="h-3.5 w-3.5 text-zinc-500" />
                      <span className="text-xs text-zinc-300">
                        {item.description}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {item.keys.map((key) => (
                        <kbd
                          key={key}
                          className="min-w-[24px] rounded border border-white/[0.1] bg-white/[0.04] px-1.5 py-0.5 text-center font-mono text-[10px] font-semibold text-zinc-300"
                        >
                          {key}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.06] bg-[#0b0e14] px-5 py-3">
          <span className="text-[11px] text-zinc-500">
            Use ⌘ instead of Ctrl on macOS
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setOpen(false)}
            className="h-7 gap-1 text-xs text-zinc-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default KeyboardShortcuts;
