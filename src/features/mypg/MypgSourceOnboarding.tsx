'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { MYPG_PROVIDER_LABEL, mypgApi, type MypgProvider, type MypgQrisSource } from '@/lib/api/mypg';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { GATEWAYS } from './MypgGateway';
import { ProviderLogo } from './ProviderLogo';

const OWN_PROVIDERS = Object.keys(MYPG_PROVIDER_LABEL) as MypgProvider[];

/** Pola kotak kode QR sederhana (hiasan, bukan QR yang bisa di-scan). */
function QrArt({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[
        [0, 0],
        [22, 0],
        [0, 22],
      ].map(([cx, cy]) => (
        <g key={`${cx}-${cy}`} transform={`translate(${cx} ${cy})`}>
          <rect x="1" y="1" width="12" height="12" rx="3" className="fill-none stroke-primary" strokeWidth="2" />
          <rect x="4.5" y="4.5" width="5" height="5" rx="1.5" className="fill-primary" />
        </g>
      ))}
      <path d="M17 2h2v5h-2zM17 11h2v6h-6v-2h4zM2 17h7v2H2zM22 17h5v2h-5zM30 17h6v2h-6zM17 22h2v4h-2zM22 22h5v5h-5zM31 23h5v3h-5zM17 30h5v2h-5zM26 30h3v6h-3zM32 30h4v6h-4z" className="fill-primary" />
    </g>
  );
}

function OwnQrisArt() {
  return (
    <svg viewBox="0 0 200 112" className="h-28 w-full" aria-hidden="true">
      <rect x="68" y="10" width="64" height="118" rx="12" className="fill-card stroke-primary/40" strokeWidth="2" />
      <rect x="90" y="16" width="20" height="4" rx="2" className="fill-primary/25" />
      <QrArt x={82} y={34} />
      <rect x="82" y="80" width="36" height="5" rx="2.5" className="fill-primary/20" />
      <rect x="88" y="90" width="24" height="5" rx="2.5" className="fill-primary/15" />
      <g>
        <rect x="112" y="24" width="66" height="26" rx="8" className="fill-card stroke-primary/25" strokeWidth="1.5" />
        <circle cx="126" cy="37" r="7" className="fill-emerald-500" />
        <path d="m122.8 37 2.3 2.3 4-4.4" className="fill-none stroke-white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="138" y="31" width="30" height="4" rx="2" className="fill-primary/35" />
        <rect x="138" y="39" width="20" height="4" rx="2" className="fill-primary/20" />
      </g>
    </svg>
  );
}

function GatewayArt() {
  return (
    <svg viewBox="0 0 200 112" className="h-28 w-full" aria-hidden="true">
      <path d="M62 56h30M108 56h30" className="stroke-primary/40" strokeWidth="2" strokeDasharray="3 4" strokeLinecap="round" />
      <rect x="12" y="29" width="54" height="54" rx="12" className="fill-card stroke-primary/40" strokeWidth="2" />
      <QrArt x={20.5} y={37.5} />
      <circle cx="100" cy="56" r="15" className="fill-primary" />
      <path d="m101.5 47-7 10h5l-1 8 7-10h-5z" className="fill-primary-foreground" />
      <rect x="134" y="35" width="56" height="42" rx="9" className="fill-card stroke-primary/40" strokeWidth="2" />
      <rect x="134" y="44" width="56" height="7" className="fill-primary/25" />
      <rect x="142" y="58" width="22" height="4" rx="2" className="fill-primary/35" />
      <rect x="142" y="66" width="14" height="4" rx="2" className="fill-primary/20" />
      <circle cx="180" cy="66" r="4" className="fill-emerald-500" />
    </svg>
  );
}

function SourceOption({
  art,
  title,
  desc,
  providers,
  onClick,
}: {
  art: React.ReactNode;
  title: string;
  desc: string;
  providers: MypgQrisSource[];
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col overflow-hidden rounded-xl border bg-card text-left transition-all hover:border-primary hover:shadow-lg hover:shadow-primary/10 focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <span className="block w-full bg-gradient-to-b from-primary/10 to-primary/5 pt-3">{art}</span>
      <span className="flex w-full flex-1 flex-col gap-1.5 p-4">
        <span className="flex items-center justify-between gap-2 text-base font-semibold">
          {title}
          <ArrowRight className="size-4 shrink-0 text-primary transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
        </span>
        <span className="text-sm text-muted-foreground">{desc}</span>
        <span className="mt-auto flex flex-wrap gap-1.5 pt-2">
          {providers.map((provider) => (
            <ProviderLogo key={provider} provider={provider} className="h-8 w-16 p-1.5" />
          ))}
        </span>
      </span>
    </button>
  );
}

/** Popup pilihan sumber QRIS untuk toko yang belum punya QRIS maupun payment gateway. Muncul lagi tiap halaman dibuka sampai ada yang terhubung. */
export function MypgSourceOnboarding() {
  const router = useRouter();
  const { data: sources } = useQuery({ queryKey: ['mypg-qris'], queryFn: mypgApi.getQris, select: (res) => res.data });
  const [closed, setClosed] = useState(false);

  if (!sources || sources.length || closed) return null;

  const close = () => setClosed(true);
  const choose = (source: 'own' | 'gateway') => {
    close();
    router.push(`/dashboard/mypg/devices?source=${source}`);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto p-5 sm:max-w-2xl sm:p-6">
        <DialogHeader className="pr-6">
          <DialogTitle className="text-xl">Mau terima pembayaran lewat mana?</DialogTitle>
          <DialogDescription>Pilih satu untuk memulai. Anda bisa menambah atau menggantinya kapan saja.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <SourceOption
            art={<OwnQrisArt />}
            title="Saya sudah punya QRIS"
            desc="Pakai QRIS sendiri. Uang langsung masuk ke akun Anda."
            providers={OWN_PROVIDERS}
            onClick={() => choose('own')}
          />
          <SourceOption
            art={<GatewayArt />}
            title="Pakai platform lain"
            desc="Belum punya QRIS? Hubungkan payment gateway, terdeteksi otomatis tanpa HP."
            providers={GATEWAYS.map((g) => g.provider)}
            onClick={() => choose('gateway')}
          />
        </div>
        <Button variant="ghost" size="sm" className="justify-self-center text-muted-foreground" onClick={close}>
          Nanti saja
        </Button>
      </DialogContent>
    </Dialog>
  );
}
