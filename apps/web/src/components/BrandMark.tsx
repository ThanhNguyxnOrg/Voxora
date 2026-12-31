import Link from 'next/link';

export function BrandMark({ href = '/' }: { href?: string }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="18"
          height="18"
          rx="5"
          fill="var(--bg-elevated)"
          stroke="var(--border-strong)"
          strokeWidth="1"
        />
        <circle
          cx="10"
          cy="10"
          r="3.2"
          fill="var(--accent-ok)"
          className="transition-transform duration-200 group-hover:scale-110"
        />
      </svg>
      <span>Voxora</span>
    </Link>
  );
}
