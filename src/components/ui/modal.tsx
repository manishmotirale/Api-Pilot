"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ModalProps {
  children: React.ReactNode;
  title: string;
  description?: string;
  isOpen: boolean;
  onClose: () => void;
  onSubmit?: () => void;
  submitText?: string;
  cancelText?: string;
  showFooter?: boolean;
  submitVariant?:
    | "default"
    | "destructive"
    | "outline"
    | "secondary"
    | "ghost"
    | "link";
  submitDisabled?: boolean;
  size?: string;
  className?: string;
}

const Modal: React.FC<ModalProps> = ({
  children,
  title,
  description,
  isOpen,
  onClose,
  onSubmit,
  submitText = "Submit",
  cancelText = "Cancel",
  showFooter = true,
  submitVariant = "default",
  submitDisabled = false,
  size,
  className = "",
}) => {
  const handleSubmit = () => {
    if (onSubmit && !submitDisabled) {
      onSubmit();
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className={cn(
          "sm:max-w-md border border-white/[0.08] bg-[#0e1118] p-0 text-zinc-100 shadow-2xl shadow-black/60 overflow-hidden",
          size,
          className,
        )}
      >
        <DialogHeader className="border-b border-white/[0.06] bg-[#0b0e14] px-5 py-4">
          <DialogTitle className="text-base font-semibold tracking-tight text-white">
            {title}
          </DialogTitle>
          {description && (
            <DialogDescription className="text-xs text-zinc-400">
              {description}
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="px-5 py-4">{children}</div>

        {showFooter && (
          <DialogFooter className="mx-0 mb-0 flex flex-row items-center justify-end gap-2 rounded-none border-t border-white/[0.06] bg-[#0b0e14] px-5 py-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="border-white/[0.08] bg-transparent text-zinc-300 hover:bg-white/[0.06] hover:text-white"
            >
              {cancelText}
            </Button>
            {onSubmit && (
              <Button
                type="button"
                size="sm"
                disabled={submitDisabled}
                variant={submitVariant === "destructive" ? "destructive" : "default"}
                className={cn(
                  submitVariant === "destructive"
                    ? "bg-rose-600 text-white hover:bg-rose-500"
                    : "bg-indigo-600 text-white hover:bg-indigo-500",
                )}
                onClick={handleSubmit}
              >
                {submitText}
              </Button>
            )}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default Modal;
