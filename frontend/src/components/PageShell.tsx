import { SiteHeader } from "@/components/SiteHeader";

type PageShellProps = {
  children: React.ReactNode;
  showHeader?: boolean;
};

export function PageShell({ children, showHeader = true }: PageShellProps) {
  return (
    <div className="flex min-h-full flex-col bg-[var(--background)]">
      {showHeader && <SiteHeader />}
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-10">
        {children}
      </div>
    </div>
  );
}
