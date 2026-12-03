import React from "react";
import { redirect } from "next/navigation";

import { currentUser } from "@/modules/authentication/actions";
import Header from "@/modules/layout/components/header";
import { initializeWorkspace } from "@/modules/workspace/actions";
import TabbedLeftPanel from "@/modules/workspace/components/tabbed-left-panel";
import { WorkspaceInitializer } from "./workspace-initializer";
import { WorkspaceProvider } from "./workspace-context";

export const dynamic = "force-dynamic";

const RootLayout = async ({ children }: { children: React.ReactNode }) => {
  const [user, workspaceResult] = await Promise.all([
    currentUser(),
    initializeWorkspace(),
  ]);

  if (!user) {
    redirect("/sign-in");
  }

  if (!workspaceResult.workspace) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#090b10] text-zinc-100">
        <div className="rounded-xl border border-white/[0.08] bg-[#0e1118] p-6 text-center">
          <h1 className="text-lg font-semibold">Workspace Unavailable</h1>
          <p className="mt-1.5 text-xs text-zinc-400">
            Could not initialize your workspace. Please refresh and try again.
          </p>
        </div>
      </div>
    );
  }

  const workspace = workspaceResult.workspace;

  return (
    <WorkspaceProvider workspace={{ id: workspace.id, name: workspace.name }}>
      <WorkspaceInitializer
        initialWorkspace={{ id: workspace.id, name: workspace.name }}
      />
      <div className="flex h-screen w-full flex-col overflow-hidden bg-[#090b10] text-zinc-100">
        <div className="relative z-40 h-14 shrink-0 border-b border-white/[0.07] bg-[#0b0e14]">
          <Header user={user} workspace={workspace} />
        </div>

        <main className="flex min-h-0 flex-1 overflow-hidden">
          <aside className="flex h-full w-[52px] shrink-0 flex-col border-r border-white/[0.07] bg-[#0b0e14]">
            <TabbedLeftPanel />
          </aside>

          <section className="relative min-w-0 flex-1 overflow-hidden bg-[#090b10]">
            <div className="relative h-full w-full overflow-hidden">
              {children}
            </div>
          </section>
        </main>
      </div>
    </WorkspaceProvider>
  );
};

export default RootLayout;
