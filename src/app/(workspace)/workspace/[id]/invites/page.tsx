"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ArrowLeft,
  Check,
  Copy,
  Link as LinkIcon,
  Loader2,
  Mail,
  Shield,
  UserPlus,
  Users,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import {
  useGenerateWorkspaceInvite,
  useWorkspaceMembers,
} from "@/modules/invites/hooks/invite";
import { useGetWorkspace } from "@/modules/workspace/hooks/workspace";

export default function InvitesPage() {
  const router = useRouter();
  const params = useParams();
  const workspaceId = params.id as string;

  const { data: workspace } = useGetWorkspace(workspaceId);
  const { data: members, isLoading: isLoadingMembers } =
    useWorkspaceMembers(workspaceId);

  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const { mutateAsync: generateInviteToken, isPending } =
    useGenerateWorkspaceInvite(workspaceId);

  const onGenerateInviteToken = async () => {
    try {
      const inviteUrl = await generateInviteToken();
      const token = inviteUrl.split("/invite/")[1];
      setInviteToken(token);
      toast.success("Invite link generated!", {
        description: "Copy and share this link with your teammates.",
      });
    } catch (error) {
      toast.error("Failed to generate invite link", {
        description:
          error instanceof Error ? error.message : "Please try again",
      });
    }
  };

  const onCopyInviteLink = () => {
    if (!inviteToken) return;
    const inviteUrl = `${window.location.origin}/invite/${inviteToken}`;
    navigator.clipboard
      .writeText(inviteUrl)
      .then(() => {
        setCopied(true);
        toast.success("Invite link copied to clipboard");
        setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {
        toast.error("Failed to copy link");
      });
  };

  const memberList = members || [];

  return (
    <div className="flex h-full w-full flex-col bg-[#090b10]">
      {/* Header */}
      <div className="border-b border-white/[0.07] bg-[#0b0e14]">
        <div className="mx-auto max-w-4xl px-6 py-5">
          <button
            type="button"
            onClick={() => router.back()}
            className="group mb-3 inline-flex items-center gap-1.5 text-xs text-zinc-400 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
            Back to Workspace
          </button>

          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-white">
                Team & Invitations
              </h1>
              <p className="mt-1 text-xs text-zinc-400">
                Manage collaborators for{" "}
                <span className="font-medium text-indigo-400">
                  {workspace?.name || "this workspace"}
                </span>
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10">
              <UserPlus className="h-5 w-5 text-indigo-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl px-6 py-6">
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Main Column */}
            <div className="space-y-5 lg:col-span-2">
              {/* Generate Invite Card */}
              <div className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#0e1118]">
                <div className="border-b border-white/[0.06] bg-[#0b0e14] px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <LinkIcon className="h-4 w-4 text-indigo-400" />
                    <div>
                      <h2 className="text-sm font-semibold text-white">
                        Shareable Invite Link
                      </h2>
                      <p className="text-xs text-zinc-500">
                        Single-use link valid for 7 days
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-5">
                  {!inviteToken ? (
                    <div className="space-y-4">
                      <p className="text-xs leading-relaxed text-zinc-400">
                        Generate a secure invite link to grant access to shared
                        collections, saved requests, and environments in{" "}
                        <span className="text-zinc-200">
                          {workspace?.name || "this workspace"}
                        </span>
                        .
                      </p>

                      <Button
                        type="button"
                        onClick={onGenerateInviteToken}
                        disabled={isPending}
                        className="h-9 w-full gap-2 bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-500"
                      >
                        {isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <LinkIcon className="h-4 w-4" />
                            Generate Invite Link
                          </>
                        )}
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <Label
                          htmlFor="invite-url"
                          className="text-xs text-zinc-300"
                        >
                          Invite URL
                        </Label>

                        <div className="flex gap-2">
                          <Input
                            id="invite-url"
                            readOnly
                            value={`${typeof window !== "undefined" ? window.location.origin : ""}/invite/${inviteToken}`}
                            className="h-9 flex-1 border-white/[0.08] bg-[#131722] font-mono text-xs text-zinc-200"
                            onClick={(e) => e.currentTarget.select()}
                          />

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={onCopyInviteLink}
                            className="h-9 shrink-0 gap-1.5 border-white/[0.08] bg-[#131722] text-xs text-zinc-200 hover:bg-white/[0.06]"
                          >
                            {copied ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            {copied ? "Copied" : "Copy"}
                          </Button>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5 rounded-lg border border-indigo-500/20 bg-indigo-500/[0.06] p-3">
                        <Mail className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                        <p className="text-xs leading-relaxed text-zinc-400">
                          Anyone who signs in with this link will be added as a
                          workspace member. The link is automatically consumed
                          once accepted.
                        </p>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setInviteToken(null)}
                        className="h-8 w-full border-white/[0.08] bg-transparent text-xs text-zinc-300 hover:bg-white/[0.05]"
                      >
                        Generate Another Link
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {/* Members List Card */}
              <div className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#0e1118]">
                <div className="flex items-center justify-between border-b border-white/[0.06] bg-[#0b0e14] px-5 py-3.5">
                  <h2 className="text-sm font-semibold text-white">
                    Workspace Members
                  </h2>
                  <span className="rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                    {memberList.length}
                  </span>
                </div>

                <div className="divide-y divide-white/[0.05]">
                  {isLoadingMembers ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
                    </div>
                  ) : memberList.length === 0 ? (
                    <p className="py-8 text-center text-xs text-zinc-500">
                      No members found.
                    </p>
                  ) : (
                    memberList.map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center justify-between gap-3 px-5 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar className="h-8 w-8 shrink-0 border border-white/[0.1]">
                            <AvatarImage
                              src={member.user.image || undefined}
                              alt={member.user.name}
                            />
                            <AvatarFallback className="bg-indigo-500/15 text-xs font-semibold text-indigo-300">
                              {(member.user.name || member.user.email || "U")
                                .charAt(0)
                                .toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-zinc-100">
                              {member.user.name}
                            </p>
                            <p className="truncate text-[11px] text-zinc-500">
                              {member.user.email}
                            </p>
                          </div>
                        </div>

                        <span className="shrink-0 rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] font-medium uppercase text-zinc-300">
                          {member.role}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="space-y-4">
              <div className="rounded-xl border border-white/[0.07] bg-[#0e1118] p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xl font-bold text-white">
                      {isLoadingMembers ? "—" : memberList.length}
                    </p>
                    <p className="text-xs text-zinc-500">
                      Active{" "}
                      {memberList.length === 1 ? "Member" : "Members"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-white/[0.07] bg-[#0e1118] p-4">
                <div className="flex items-start gap-2.5">
                  <Shield className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <div>
                    <h3 className="text-xs font-semibold text-zinc-200">
                      Security & Expiration
                    </h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
                      Invite links expire automatically after 7 days and are
                      revoked immediately once accepted.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
