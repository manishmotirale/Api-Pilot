"use client";

import { Hint } from "@/components/ui/hint";
import { Radio, Webhook } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TabbedLeftPanel = () => {
  const pathname = usePathname();
  const activeTab = pathname.startsWith("/realtime") ? "realtime" : "rest";

  const sidebarItems = [
    {
      icon: Webhook,
      label: "REST Client",
      key: "rest",
      link: "/",
    },
    {
      icon: Radio,
      label: "WebSocket",
      key: "realtime",
      link: "/realtime",
    },
  ];

  return (
    <div className="flex h-full w-full flex-col items-center py-3">
      <div className="flex flex-col gap-2">
        {sidebarItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;

          return (
            <Hint key={item.key} label={item.label} side="right">
              <Link
                href={item.link}
                className={cn(
                  "relative flex h-9 w-9 items-center justify-center rounded-lg transition-colors",
                  isActive
                    ? "bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30"
                    : "text-zinc-500 hover:bg-white/[0.05] hover:text-zinc-200",
                )}
              >
                {isActive && (
                  <span className="absolute -left-[7px] h-5 w-0.5 rounded-full bg-indigo-500" />
                )}
                <Icon className="h-4 w-4" />
              </Link>
            </Hint>
          );
        })}
      </div>
    </div>
  );
};

export default TabbedLeftPanel;
