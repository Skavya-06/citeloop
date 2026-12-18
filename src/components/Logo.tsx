import Link from "next/link";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 group">
      <span className="relative inline-flex h-8 w-8 items-center justify-center rounded-xl bg-accent text-inkdark shadow-[0_6px_20px_rgba(200,247,82,0.25)]">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M7 17c0-1.5 1-2.5 2.5-3L15 12.3c1.5-.5 2.5-1.5 2.5-3 0-1.6-1.4-2.8-3.2-2.8-1.7 0-3 1-3.3 2.5"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path d="M4.5 20.5h15" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </span>
      {!compact && (
        <span className="text-lg font-bold tracking-tight text-ink">
          Cite<span className="text-accent">Loop</span>
        </span>
      )}
    </Link>
  );
}
