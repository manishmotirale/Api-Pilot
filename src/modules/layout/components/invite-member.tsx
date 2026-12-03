"use client";

import { Button } from "@/components/ui/button";
import { UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useWorkspaceStore } from "../store";

const InviteMember = () => {
  const router = useRouter();
  const { selectedWorkspace } = useWorkspaceStore();

  const handleInviteClick = () => {
    if (!selectedWorkspace?.id) {
      toast.error("No workspace selected");
      return;
    }

    router.push(`/workspace/${selectedWorkspace.id}/invites`);
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleInviteClick}
      title="Invite Team Members"
      className="h-8 gap-1.5 rounded-lg border-white/[0.08] bg-[#131722] px-2.5 text-xs font-medium text-zinc-300 hover:border-indigo-500/40 hover:bg-indigo-500/10 hover:text-indigo-200"
    >
      <UserPlus className="h-3.5 w-3.5 text-indigo-400" />
      <span className="hidden lg:inline">Invite</span>
    </Button>
  );
};

export default InviteMember;
