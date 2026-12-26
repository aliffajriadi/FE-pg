'use client';

import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Banknote, CheckCircle2, ReceiptText, ShoppingCart } from 'lucide-react';
import { adminApi, type MypgStats } from '@/lib/api/admin';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DateRangeFilter, rangeToQuery, type DateRange } from '@/components/shared/DateRangeFilter';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { ToneBadge } from '@/components/shared/StatusBadge';
import { TableState } from '@/components/shared/TableState';

const DAY_MS = 24 * 60 * 60 * 1000;

function StatsSection({ title, stats }: { title: string; stats: MypgStats }) {
  return (
    <section className="space-y-3">
      <h2 className="font-semibold">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          label="Total Uang Ditangani"
          value={formatCurrency(stats.totalVolume)}
          hint="Dibayar pembeli, termasuk biaya admin & kode unik"
          icon={Banknote}
          className="border-primary/40 bg-primary/5"
        />
        <StatCard
          label="Nominal Pesanan"
          value={formatCurrency(stats.totalAmount)}
          hint="Tanpa biaya admin & kode unik"
          icon={ReceiptText}
        />
        <StatCard label="Total Transaksi" value={stats.totalOrders.toLocaleString('id-ID')} hint="Semua invoice dibuat" icon={ShoppingCart} />
        <StatCard label="Transaksi Dibayar" value={stats.paidOrders.toLocaleString('id-ID')} icon={CheckCircle2} />
      </div>
    </section>
  );
}

function TopStoresSection() {
  const { data, isLoading, error, dataUpdatedAt } = useQuery({
    queryKey: ['admin-mypg-top-stores'],
    queryFn: adminApi.getMypgTopStores,
    select: (res) => res.data,
  });
  const rows = data ?? [];

  return (
    <section className="space-y-3">
      <div>
        <h2 className="font-semibold">Toko dengan Transaksi Terbesar</h2>
        <p className="text-sm text-muted-foreground">10 teratas dari semua waktu, hanya toko dengan lisensi MyPG aktif.</p>
      </div>
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">#</TableHead>
              <TableHead>Toko</TableHead>
              <TableHead className="text-right">Total Uang</TableHead>
              <TableHead className="text-right">Limit Terpakai</TableHead>
              <TableHead className="text-right">Sisa Limit</TableHead>
              <TableHead>Aktif Sampai</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableState
              colSpan={6}
              isLoading={isLoading}
              error={error}
              isEmpty={!rows.length}
              emptyText="Belum ada transaksi dari toko dengan lisensi aktif"
            />
            {rows.map((store, i) => (
              <TableRow key={store.id}>
                <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                <TableCell className="font-medium">{store.name}</TableCell>
                <TableCell className="text-right">
                  <p className="font-medium">{formatCurrency(store.totalVolume)}</p>
                  <p className="text-xs text-muted-foreground">{store.paidOrders.toLocaleString('id-ID')} trx</p>
                </TableCell>
                <TableCell className="text-right">
                  {store.quota.limit === null ? (
                    '-'
                  ) : (
                    <>
                      <p>{formatCurrency(store.quota.used)}</p>
                      <p className="text-xs text-muted-foreground">dari {formatCurrency(store.quota.limit)}</p>
                    </>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {store.quota.remaining === null ? (
                    'Tanpa batas'
                  ) : store.quota.remaining > 0 ? (
                    formatCurrency(store.quota.remaining)
                  ) : (
                    <ToneBadge tone="danger">Habis</ToneBadge>
                  )}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <p>{formatDate(store.mypgActiveUntil)}</p>
                  <p className="text-xs text-muted-foreground">
                    {Math.max(0, Math.ceil((new Date(store.mypgActiveUntil).getTime() - dataUpdatedAt) / DAY_MS))} hari lagi
                  </p>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </section>
  );
}

export default function AdminMypgOverview() {
  const [range, setRange] = useState<DateRange>(() => {
    const today = format(new Date(), 'yyyy-MM-dd');
    return { from: today, to: today };
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-mypg-overview', range],
    queryFn: () => adminApi.getMypgOverview(rangeToQuery(range)),
    select: (res) => res.data,
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader title="Ikhtisar MyPG" description="Total transaksi dan uang yang ditangani MyPG dari semua merchant.">
        <DateRangeFilter value={range} onChange={setRange} />
      </PageHeader>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : error || !data ? (
        <Card>
          <CardContent className="text-destructive">Gagal memuat ikhtisar MyPG: {error?.message}</CardContent>
        </Card>
      ) : (
        <>
          <StatsSection title="Total Keseluruhan (Semua Waktu)" stats={data.allTime} />
          <StatsSection title="Rentang Tanggal" stats={data.range} />
        </>
      )}

      <TopStoresSection />
    </>
  );
}
