import Link from "next/link";

type SiteHeaderProps = {
  title?: string;
};

export function SiteHeader({ title = "University Portal" }: SiteHeaderProps) {
  return (
    <header className="border-b border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-6 py-4">
        <Link href="/" className="text-sm font-semibold tracking-tight text-[var(--foreground)]">
          {title}
        </Link>
        <nav className="flex items-center gap-4 text-sm text-[var(--muted)]">
          <Link href="/connect" className="hover:text-[var(--foreground)]">
            Connect
          </Link>
          <Link href="/issue" className="hover:text-[var(--foreground)]">
            Issue
          </Link>
          <Link href="/login" className="hover:text-[var(--foreground)]">
            Login
          </Link>
        </nav>
      </div>
    </header>
  );
}
