'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock,
  Gauge,
  GraduationCap,
  QrCode,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { MYPG_SOURCE_LABEL, isGatewaySource, mypgApi, type MypgSummary } from '@/lib/api/mypg';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { PageHeader } from '@/components/shared/PageHeader';
import { CreateMypgOrderDialog } from './CreateMypgOrderDialog';
import { MypgSourceOnboarding } from './MypgSourceOnboarding';

const chartConfig = { totalAmount: { label: 'Penjualan', color: 'var(--chart-5)' } } satisfies ChartConfig;

function SetupChecklist({
  licensed,
  hasQris,
  needsDevice,
  hasDevice,
  online,
}: {
  licensed: boolean;
  hasQris: boolean;
  needsDevice: boolean;
  hasDevice: boolean;
  online: boolean;
}) {
  const items = [
    { done: licensed, label: 'Aktifkan lisensi MyPG', href: '/dashboard/mypg/billing' },
    { done: hasQris, label: 'Tambahkan QRIS atau payment gateway', href: '/dashboard/mypg/devices' },
    ...(needsDevice
      ? [
          { done: hasDevice, label: 'Daftarkan HP & pasang APK', href: '/dashboard/mypg/devices' },
          { done: online, label: 'Pastikan HP online', href: '/dashboard/mypg/devices' },
        ]
      : []),
  ];
  const doneCount = items.filter((i) => i.done).length;
  if (doneCount === items.length) return null;

  return (
    <Card className="border-amber-500/40 bg-amber-500/5" size="sm">
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="size-4 shrink-0 text-amber-600" />
          <p className="flex-1 font-medium">Lengkapi pengaturan agar pembayaran terdeteksi otomatis</p>
          <span className="text-xs font-medium text-muted-foreground">
            {doneCount}/{items.length} selesai
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-amber-500/15">
          <div className="h-full rounded-full bg-amber-500" style={{ width: `${(doneCount / items.length) * 100}%` }} />
        </div>
        <ul className={`grid gap-2 sm:grid-cols-2 ${needsDevice ? 'lg:grid-cols-4' : ''}`}>
          {items.map((item) =>
            item.done ? (
              <li key={item.label} className="flex items-center gap-2 rounded-md px-2.5 py-2 text-sm text-muted-foreground">
                <CheckCircle2 className="size-4 shrink-0 text-emerald-600" /> {item.label}
              </li>
            ) : (
              <li key={item.label}>
                <Link
                  href={item.href}
                  className="flex items-center gap-2 rounded-md border border-amber-500/30 bg-background px-2.5 py-2 text-sm font-medium transition-colors hover:border-amber-500"
                >
                  <Clock className="size-4 shrink-0 text-amber-600" />
                  <span className="flex-1">{item.label}</span>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </Link>
              </li>
            ),
          )}
        </ul>
      </CardContent>
    </Card>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: typeof Wallet;
  label: string;
  value: string;
  hint: string;
  tone?: 'good' | 'bad';
}) {
  return (
    <Card size="sm">
      <CardContent className="space-y-1.5">
        <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Icon className="size-3.5" /> {label}
        </p>
        <p className="truncate text-lg font-bold sm:text-xl" title={value}>
          {value}
        </p>
        <p
          className={`truncate text-xs ${tone === 'bad' ? 'text-destructive' : tone === 'good' ? 'text-emerald-600' : 'text-muted-foreground'}`}
        >
          {hint}
        </p>
      </CardContent>
    </Card>
  );
}

function LicenseCard({ data }: { data: MypgSummary }) {
  const { quota, licenseActive, activeUntil, daysLeft } = data;
  const unlimited = quota.limit === null;
  const percent = unlimited || !quota.limit ? 0 : Math.min(100, (quota.used / quota.limit) * 100);
  const quotaTone = percent >= 100 ? 'bg-destructive' : percent >= 80 ? 'bg-amber-500' : 'bg-emerald-500';
  const daysTone = !licenseActive ? 'text-destructive' : daysLeft <= 3 ? 'text-amber-600' : 'text-foreground';

  return (
    <Card size="sm">
      <CardContent className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <CalendarClock className="size-3.5" /> Masa Aktif Lisensi
          </p>
          <p className={`text-lg font-bold sm:text-xl ${daysTone}`}>
            {licenseActive ? `${daysLeft} hari lagi` : activeUntil ? 'Sudah berakhir' : 'Belum aktif'}
          </p>
          <p className="text-xs text-muted-foreground">
            {activeUntil
              ? `${licenseActive ? 'Berlaku hingga' : 'Berakhir pada'} ${formatDate(activeUntil, false)}`
              : 'Masukkan kode lisensi di Billing'}
          </p>
        </div>

        <div className="space-y-1.5">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Gauge className="size-3.5" /> Kuota Transaksi
          </p>
          {unlimited ? (
            <>
              <p className="text-lg font-bold sm:text-xl">Tanpa batas</p>
              <p className="text-xs text-muted-foreground">{formatCurrency(data.paidVolume)} total transaksi lunas</p>
            </>
          ) : (
            <>
              <p className="text-lg font-bold sm:text-xl">
                {formatCurrency(quota.remaining)} <span className="text-xs font-normal text-muted-foreground">tersisa</span>
              </p>
              <div
                className="h-2 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuenow={Math.round(percent)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className={`h-full rounded-full transition-all ${quotaTone}`} style={{ width: `${percent}%` }} />
              </div>
              <p className="text-xs text-muted-foreground">
                {formatCurrency(quota.used)} dari {formatCurrency(quota.limit)} terpakai ({Math.round(percent)}%), termasuk biaya admin
              </p>
            </>
          )}
        </div>
      </CardContent>
      {(percent >= 80 || !licenseActive) && (
        <CardContent>
          <Link
            href="/dashboard/mypg/billing"
            className="flex items-center justify-between rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-sm font-medium transition-colors hover:border-amber-500"
          >
            {!licenseActive
              ? 'Lisensi tidak aktif. Tambah kode lisensi'
              : percent >= 100
                ? 'Kuota habis. Tambah kode lisensi'
                : 'Kuota hampir habis. Tambah kode lisensi'}
            <ChevronRight className="size-4 text-muted-foreground" />
          </Link>
        </CardContent>
      )}
    </Card>
  );
}

export default function MypgOverview() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['mypg-summary'],
    queryFn: mypgApi.getSummary,
    select: (res) => res.data,
    refetchInterval: 30_000,
  });

  const { data: shopee } = useQuery({
    queryKey: ['mypg-shopee'],
    queryFn: mypgApi.getShopee,
    select: (res) => res.data,
    refetchInterval: 30_000,
  });
  const onlineCount = data?.devices.filter((d) => d.isActive && d.isOnline).length ?? 0;
  const source = data?.activeQris?.provider;
  const viaGateway = isGatewaySource(source);
  // Gateway dan Shopee Otomatis dipantau server, jadi HP hanya wajib untuk QRIS sendiri lainnya
  const needsDevice = !viaGateway && !(source === 'SHOPEEPAY' && shopee?.status === 'CONNECTED');

  return (
    <>
      <MypgSourceOnboarding />
      <PageHeader title="Beranda MyPG" description={
          source && viaGateway
            ? `Pembayaran diproses lewat akun ${MYPG_SOURCE_LABEL[source]} Anda.`
            : 'Pembayaran masuk langsung ke QRIS Anda sendiri.'
        }>
        <Link href="/dashboard/mypg/panduan" className={buttonVariants({ variant: 'outline' })}>
          <GraduationCap /> Panduan Pemula
        </Link>
        <CreateMypgOrderDialog />
      </PageHeader>

      {isLoading ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : error || !data ? (
        <Card>
          <CardContent className="text-destructive">Gagal memuat data: {error?.message}</CardContent>
        </Card>
      ) : (
        <>
          <SetupChecklist
            licensed={data.licenseActive}
            hasQris={!!data.activeQris}
            needsDevice={needsDevice}
            hasDevice={data.devices.length > 0}
            online={onlineCount > 0}
          />

          {shopee?.status === 'NEEDS_LOGIN' && (
            <Link
              href="/dashboard/mypg/devices"
              className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/5 px-4 py-3 text-sm transition-colors hover:border-amber-500"
            >
              <span className="flex items-center gap-2">
                <AlertTriangle className="size-4 shrink-0 text-amber-600" />
                <span>
                  <b>Sambungan Shopee terputus.</b> Pembayaran ShopeePay tidak terdeteksi otomatis. Login ulang di Perangkat &amp; QRIS.
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          )}

          <LicenseCard data={data} />

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat icon={Wallet} label="Penjualan Hari Ini" value={formatCurrency(data.todayVolume)} hint={`${data.todayCount} transaksi`} />
            <Stat icon={Clock} label="Menunggu Bayar" value={formatCurrency(data.pendingAmount)} hint={`${data.pendingCount} invoice`} />
            <Stat
              icon={QrCode}
              label={viaGateway ? 'Gateway Aktif' : 'QRIS Aktif'}
              value={data.activeQris?.name ?? 'Belum ada'}
              hint={data.activeQris ? MYPG_SOURCE_LABEL[data.activeQris.provider] : 'Tambahkan QRIS'}
              tone={data.activeQris ? undefined : 'bad'}
            />
            {needsDevice ? (
              <Stat
                icon={Smartphone}
                label="HP Online"
                value={`${onlineCount} dari ${data.devices.length}`}
                hint={onlineCount ? 'Siap menerima pembayaran' : 'Tidak ada HP online'}
                tone={onlineCount ? 'good' : 'bad'}
              />
            ) : (
              <Stat icon={CheckCircle2} label="Deteksi Pembayaran" value="Otomatis" hint="Tanpa HP" tone="good" />
            )}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Penjualan MyPG (7 Hari Terakhir)</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-64 w-full">
                <AreaChart data={data.chartData}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={70}
                    tickFormatter={(v: number) => new Intl.NumberFormat('id-ID', { notation: 'compact' }).format(v)}
                  />
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        formatter={(value) => (
                          <span>
                            Penjualan: <strong>{formatCurrency(Number(value))}</strong>
                          </span>
                        )}
                      />
                    }
                  />
                  <Area
                    dataKey="totalAmount"
                    type="monotone"
                    stroke="var(--color-totalAmount)"
                    fill="var(--color-totalAmount)"
                    fillOpacity={0.15}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ChartContainer>
              <p className="mt-3 text-sm text-muted-foreground">
                Total sepanjang waktu: <strong>{formatCurrency(data.paidVolume)}</strong> dari {data.paidCount.toLocaleString('id-ID')}{' '}
                transaksi.
              </p>
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}
