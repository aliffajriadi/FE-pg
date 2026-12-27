import { MYPG_SOURCE_LABEL, type MypgQrisSource } from '@/lib/api/mypg';
import { cn } from '@/lib/utils';

// Tanpa file logo, nama sumber ditampilkan sebagai teks
const LOGO: Partial<Record<MypgQrisSource, string>> = {
  DANA: '/logo/dana.svg',
  SHOPEEPAY: '/logo/shopee.svg',
  GOPAY: '/logo/gopay.png',
  PIXPAYZ: '/logo/pixpayz.png',
  PGLEROI: '/logo/pgleroi.png',
  SAWERIA: '/logo/saweria.svg',
};

/** Logo sumber QRIS, dipasang di samping namanya (karena itu alt kosong). Latar putih agar terbaca di mode gelap. */
export function ProviderLogo({ provider, className }: { provider: MypgQrisSource; className?: string }) {
  return (
    <span className={cn('inline-flex h-7 w-14 shrink-0 items-center justify-center rounded-md border bg-white p-1', className)}>
      {LOGO[provider] ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={LOGO[provider]} alt="" className="max-h-full max-w-full object-contain" />
      ) : (
        <span aria-hidden className="text-[11px] leading-none font-bold text-neutral-800">
          {MYPG_SOURCE_LABEL[provider]}
        </span>
      )}
    </span>
  );
}
