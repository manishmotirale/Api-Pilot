"use client";

import Image from "next/image";
import Link from "next/link";
import UserButton from "@/modules/authentication/components/user-button";
import InviteMember from "./invite-member";
import { UserProps, WorkspaceProps } from "../types";
import SearchBar from "./search-bar";
import WorkSpace from "./workspace";
import KeyboardShortcuts from "./keyboard-shortcuts";
import RequestHistory from "@/modules/request/components/request-history";
import { useEnvironmentStore } from "@/modules/environments/store/useEnvironmentStore";
import { useEnvironments } from "@/modules/environments/hooks/environment";
import { useWorkspaceStore } from "../store";
import { Braces } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";

interface Props {
  user: UserProps;
  workspace: WorkspaceProps;
}

const Header = ({ user, workspace }: Props) => {
  const { selectedWorkspace } = useWorkspaceStore();
  const activeWorkspaceId = selectedWorkspace?.id || workspace.id;
  const { data: environments } = useEnvironments(activeWorkspaceId);
  const { activeEnvironmentId, setActiveEnvironment } = useEnvironmentStore();

  const activeEnv = environments?.find((e) => e.id === activeEnvironmentId);

  return (
    <header className="flex h-14 w-full items-center justify-between gap-3 px-3 sm:px-4">
      {/* Brand */}
      <Link
        href="/"
        className="flex shrink-0 items-center gap-2.5 rounded-lg px-1.5 py-1 transition-colors hover:bg-white/[0.04]"
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/[0.1] bg-[#131722]">
          <Image
            src="/ApiPilot.gif"
            alt="API Pilot"
            width={24}
            height={24}
            className="h-6 w-6 object-contain"
            unoptimized
          />
        </div>

        <div className="hidden sm:block">
          <span className="text-sm font-semibold tracking-tight text-white">
            API<span className="text-indigo-400">Pilot</span>
          </span>
        </div>
      </Link>

      {/* Center Command Search */}
      <div className="flex min-w-0 flex-1 justify-center px-1 sm:px-4">
        <div className="w-full max-w-md">
          <SearchBar />
        </div>
      </div>

      {/* Right Toolbar */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {/* Quick Environment Switcher */}
        {environments && environments.length > 0 && (
          <div className="hidden xl:block">
            <Select
              value={activeEnvironmentId || "none"}
              onValueChange={(val) => {
                if (!val || val === "none") {
                  setActiveEnvironment(null);
                  return;
                }
                const target = environments.find((e) => e.id === val);
                if (target) {
                  const vals =
                    target.values &&
                    typeof target.values === "object" &&
                    !Array.isArray(target.values)
                      ? Object.fromEntries(
                          Object.entries(
                            target.values as Record<string, unknown>,
                          ).map(([k, v]) => [k, String(v ?? "")]),
                        )
                      : {};
                  setActiveEnvironment({
                    id: target.id,
                    name: target.name,
                    values: vals,
                  });
                }
              }}
            >
              <SelectTrigger className="h-8 max-w-[150px] gap-1.5 border-white/[0.08] bg-[#131722] px-2.5 text-xs text-zinc-300">
                <Braces className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span className="truncate">
                  {activeEnv ? activeEnv.name : "No Env"}
                </span>
              </SelectTrigger>
              <SelectContent
                align="end"
                className="w-44 border-white/[0.08] bg-[#11151f]"
              >
                <SelectItem value="none" className="text-xs text-zinc-400">
                  No Environment
                </SelectItem>
                {environments.map((env) => (
                  <SelectItem key={env.id} value={env.id} className="text-xs">
                    {env.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="hidden md:block">
          <RequestHistory />
        </div>

        <KeyboardShortcuts />

        <InviteMember />

        <div className="hidden sm:block">
          <WorkSpace />
        </div>

        <div className="mx-0.5 hidden h-5 w-px bg-white/[0.08] sm:block" />

        <UserButton user={user} size="sm" />
      </div>
    </header>
  );
};

export default Header;
