type QrPlaceholderProps = {
  label: string;
  visible?: boolean;
};

export function QrPlaceholder({ label, visible = true }: QrPlaceholderProps) {
  if (!visible) return null;

  return (
    <div className="flex w-full flex-col items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
      <div
        className="flex h-64 w-64 items-center justify-center rounded-md border border-dashed border-[var(--border)] bg-[var(--background)]"
        aria-hidden
      >
        <div className="grid grid-cols-5 gap-1 opacity-40">
          {Array.from({ length: 25 }).map((_, i) => (
            <span
              key={i}
              className={`h-3 w-3 ${i % 3 === 0 ? "bg-[var(--foreground)]" : "bg-transparent"}`}
            />
          ))}
        </div>
      </div>
      <p className="text-center text-xs text-[var(--muted)]">{label}</p>
    </div>
  );
}
