"use client";

import { PortalNav } from "@/components/PortalNav";

type PortalShellProps = {
  children: React.ReactNode;
};

export function PortalShell({ children }: PortalShellProps) {
  return (
    <div className="flex min-h-full flex-col bg-[var(--background)]">
      <PortalNav />
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-10">
        {children}
      </div>
    </div>
  );
}
