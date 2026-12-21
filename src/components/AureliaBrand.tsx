import Link from 'next/link';

export function AureliaMonogram({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path d="M18 4L6 32H11.2L14 25H22L24.8 32H30L18 4Z" fill="url(#aurelia-gold-mark)" />
      <path d="M15.6 20.5L18 14.2L20.4 20.5H15.6Z" fill="#0F0F0E" />
      <path d="M18 4L25 22" stroke="#F6E2A1" strokeWidth="0.6" strokeOpacity="0.65" />
      <defs>
        <linearGradient id="aurelia-gold-mark" x1="8" y1="4" x2="28" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F0D88C" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#9A7824" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function AureliaBrandLink({ href = '/', compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="group flex shrink-0 items-center gap-2.5">
      <AureliaMonogram size={compact ? 24 : 28} />
      <span className={`serif font-semibold tracking-tight text-[#D4AF37] transition-opacity group-hover:opacity-90 ${compact ? 'text-xl' : 'text-2xl'}`}>
        Aurelia Residences
      </span>
    </Link>
  );
}
