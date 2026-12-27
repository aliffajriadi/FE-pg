'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ChevronRight, Plus } from 'lucide-react';
import { API_URL } from '@/lib/api/client';
import { mypgApi, type MypgGateway } from '@/lib/api/mypg';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { CopyField } from '@/components/shared/CopyField';
import { FormField } from '@/components/shared/FormField';
import { ToneBadge } from '@/components/shared/StatusBadge';
import { QrisItem } from './MypgDevices';
import { ProviderLogo } from './ProviderLogo';

/** Payment gateway yang bisa dipilih. Logonya didaftarkan di ProviderLogo. */
interface Gateway {
  provider: MypgGateway;
  name: string;
  desc: string;
  keyLabel?: string;
  keyHint: string;
  /** Dibayar lewat link halaman merchant, bukan QRIS. Key-nya opsional */
  needsLink?: boolean;
}
export const GATEWAYS: Gateway[] = [
  {
    provider: 'PIXPAYZ',
    name: 'Pixpayz',
    desc: 'QRIS otomatis, uang masuk ke saldo Pixpayz Anda. Biaya Pixpayz ditambahkan ke total pembeli.',
    keyHint: 'Ada di menu Profil dashboard Pixpayz. Disimpan terenkripsi.',
  },
  {
    provider: 'PGLEROI',
    name: 'PGLeRoi',
    desc: 'QRIS otomatis, uang masuk ke saldo PGLeRoi Anda. Kode unik ditambahkan ke total pembeli.',
    keyHint: 'Diawali sk_live_, ada di dashboard PGLeRoi. Disimpan terenkripsi.',
  },
  {
    provider: 'SAWERIA',
    name: 'Saweria',
    desc: 'Tanpa QRIS: pembeli membayar di halaman Saweria Anda dan menulis kode invoice di pesan donasi.',
    keyLabel: 'Streaming Key Saweria (opsional)',
    keyHint: 'Boleh dikosongkan. Bila diisi (kodenya saja, bukan URL), donasi palsu ditolak. Bila kosong, jangan bagikan URL Webhook ke siapa pun.',
    needsLink: true,
  },
];

function ConnectForm({ gateway, onBack, onDone }: { gateway: Gateway; onBack: () => void; onDone: () => void }) {
  const [apiKey, setApiKey] = useState('');
  const [link, setLink] = useState('');
  const connect = useApiMutation(mypgApi.connectGateway, { invalidate: [['mypg-qris'], ['mypg-summary']], onSuccess: onDone });
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        connect.mutate({ provider: gateway.provider, apiKey, ...(gateway.needsLink && { link }) });
      }}
    >
      <ProviderLogo provider={gateway.provider} className="h-12 w-28 rounded-lg p-2" />
      {gateway.needsLink && (
        <FormField label={`Link ${gateway.name}`} htmlFor="gateway-link" hint="Halaman donasi Anda, dibuka pembeli untuk membayar.">
          <Input id="gateway-link" autoFocus placeholder="https://saweria.co/namatoko" value={link} onChange={(e) => setLink(e.target.value)} />
        </FormField>
      )}
      <FormField label={gateway.keyLabel ?? `API Key ${gateway.name}`} htmlFor="gateway-key" hint={gateway.keyHint}>
        <Input id="gateway-key" type="password" autoComplete="off" autoFocus={!gateway.needsLink} value={apiKey} onChange={(e) => setApiKey(e.target.value)} />
      </FormField>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onBack} disabled={connect.isPending}>
          <ArrowLeft /> Kembali
        </Button>
        <Button type="submit" disabled={connect.isPending || !(gateway.needsLink ? link : apiKey).trim()}>
          {connect.isPending ? 'Memeriksa...' : 'Hubungkan'}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Sumber QRIS dari payment gateway lain. */
export function GatewaySection({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const { data, isLoading } = useQuery({ queryKey: ['mypg-qris'], queryFn: mypgApi.getQris, select: (res) => res.data });
  const [open, setOpen] = useState(defaultOpen);
  const [selected, setSelected] = useState<Gateway | null>(null);
  const connected = GATEWAYS.flatMap((gateway) => (data ?? []).filter((q) => q.provider === gateway.provider).map((qris) => ({ gateway, qris })));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Payment Gateway</CardTitle>
        <CardDescription>Pembayaran diproses akun payment gateway Anda, tanpa QRIS sendiri dan tanpa HP.</CardDescription>
        <CardAction>
          <Button
            size="sm"
            disabled={!data}
            onClick={() => {
              setSelected(null);
              setOpen(true);
            }}
          >
            <Plus /> Pilih Gateway
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-6">
        {isLoading ? (
          <Skeleton className="h-16 rounded-lg" />
        ) : connected.length ? (
          connected.map(({ gateway, qris }) => (
            <div key={qris.id} className="space-y-3">
              <QrisItem qris={qris} />
              <FormField
                label="URL Webhook"
                hint={`Wajib: pasang URL ini di pengaturan webhook akun ${gateway.name} agar pembayaran langsung terdeteksi.`}
              >
                <CopyField value={`${API_URL}/mypg/gateway/${gateway.provider.toLowerCase()}/${qris.gatewayToken}`} />
              </FormField>
              {gateway.needsLink && (
                <p className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
                  <b>Tes dulu:</b> kirim donasi percobaan dari {gateway.name}. Kalau muncul di <b>Notifikasi Masuk</b> di bawah, webhook sudah benar.
                  Aplikasi atau bot yang memakai API harus mendukung <code className="font-mono text-xs">payment_type: &quot;link&quot;</code> karena
                  invoice ini tidak punya QRIS.
                </p>
              )}
            </div>
          ))
        ) : (
          <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
            Belum ada payment gateway terhubung. Klik &ldquo;Pilih Gateway&rdquo; untuk memulai.
          </p>
        )}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{selected ? `Hubungkan ${selected.name}` : 'Pilih Payment Gateway'}</DialogTitle>
            <DialogDescription>
              {selected ? `Masukkan data dari akun ${selected.name} Anda.` : 'Pilih payment gateway yang akan membuat QRIS atau menerima pembayaran invoice Anda.'}
            </DialogDescription>
          </DialogHeader>
          {selected ? (
            <ConnectForm gateway={selected} onBack={() => setSelected(null)} onDone={() => setOpen(false)} />
          ) : (
            <div className="space-y-2">
              {GATEWAYS.map((gateway) => {
                const isConnected = connected.some((c) => c.gateway === gateway);
                return (
                  <button
                    key={gateway.provider}
                    type="button"
                    disabled={isConnected}
                    onClick={() => setSelected(gateway)}
                    className="flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60"
                  >
                    <ProviderLogo provider={gateway.provider} className="h-12 w-28 rounded-lg p-2" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{gateway.name}</span>
                      <span className="block text-xs text-muted-foreground">{gateway.desc}</span>
                    </span>
                    {isConnected ? <ToneBadge tone="success">Terhubung</ToneBadge> : <ChevronRight className="size-4 shrink-0 text-muted-foreground" />}
                  </button>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
