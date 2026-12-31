import Link from 'next/link';

export function BrandMark({ href = '/' }: { href?: string }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]"
    >
      <img
        src="/logo-mark.png"
        alt=""
        width={22}
        height={22}
        className="logo-for-light h-[22px] w-[22px] object-contain transition-transform duration-200 group-hover:scale-105"
      />
      <img
        src="/logo-mark-dark.png"
        alt=""
        width={22}
        height={22}
        className="logo-for-dark h-[22px] w-[22px] object-contain transition-transform duration-200 group-hover:scale-105"
      />
      <span>Voxora</span>
    </Link>
  );
}
