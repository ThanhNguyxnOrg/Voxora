import Link from 'next/link';

export function BrandMark({ href = '/' }: { href?: string }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.02em] text-[#141413]"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 18 18"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle cx="9" cy="9" r="7.5" stroke="#141413" strokeWidth="1.5" />
        <circle
          cx="9"
          cy="9"
          r="3"
          fill="#c9410e"
          className="transition-transform duration-200 group-hover:scale-110"
        />
      </svg>
      <span>Voxora</span>
    </Link>
  );
}
