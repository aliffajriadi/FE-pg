'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Check, Loader2, LockKeyhole, Unplug, UserRound } from 'lucide-react';
import { ssoApi, ssoAppQuery } from '@/lib/api/sso';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { authPath, clearLoginReturn, getToken, homePathFor, saveLoginReturn } from '@/lib/session';
import { cn } from '@/lib/utils';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { useLogout, useMe } from '../hooks';
import { CompleteProfileForm } from './CompleteProfileForm';
import { LinkWhatsAppGate } from './LinkWhatsAppGate';

/** Persetujuan "Masuk dengan Autoko": user mengizinkan software lain membaca nama dan emailnya. */
export default function SsoConsent({ clientId, state }: { clientId: string; state: string }) {
  const router = useRouter();
  const logout = useLogout(authPath('/login', clientId));
  const returnPath = `/sso?${new URLSearchParams({ client_id: clientId, state })}`;

  const app = useQuery(ssoAppQuery(clientId));

  // Diingat sebelum login agar user kembali ke sini sesudahnya, lewat jalur mana pun (kata sandi, WhatsApp, daftar)
  useEffect(() => saveLoginReturn(returnPath), [returnPath]);
  useEffect(() => {
    if (app.data && !getToken()) router.replace(authPath('/login', clientId));
  }, [app.data, clientId, router]);

  const { data: me, error: meError } = useMe();
  const user = me?.user;
  // Sama dengan syarat di backend: nomor WhatsApp opsional untuk admin dan merchant yang dibebaskan
  const needsProfile = user?.profileCompleted === false;
  const needsPhone = user?.phone === null && user.role !== 'ADMIN' && !me?.store?.waOptional;

  // Sudah sampai di sini dalam keadaan login, atau link-nya salah: login berikutnya tidak perlu kembali ke sini
  const settled = !!app.error || (!!app.data && !!user);
  useEffect(() => {
    if (settled) clearLoginReturn();
  }, [settled]);

  const switchAccount = () => {
    saveLoginReturn(returnPath);
    logout();
  };

  const decide = useApiMutation((approve: boolean) => ssoApi.authorize({ clientId, state, approve }), {
    successMessage: false,
    onSuccess: ({ data }) => window.location.assign(data.redirectTo),
  });

  if (needsProfile) return <CompleteProfileForm phone={user.phone} />;
  if (needsPhone) return <LinkWhatsAppGate role={user.role} onSkip={() => {}} />;

  const error = (!state && 'Link masuk tidak lengkap. Ulangi dari aplikasi asal.') || app.error?.message || (!user && getToken() && meError?.message);
  if (error) {
    return (
      <Card className="px-2 py-8 text-center shadow-xl shadow-primary/5">
        <CardContent className="space-y-5">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <Unplug className="size-6" />
          </span>
          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold tracking-tight">Tidak bisa masuk</h1>
            <p className="text-muted-foreground">{error}</p>
          </div>
          {user && (
            <Link href={homePathFor(user.role)} className={cn(buttonVariants({ variant: 'outline' }), 'h-11 w-full')}>
              Ke Dashboard
            </Link>
          )}
        </CardContent>
      </Card>
    );
  }
  if (!user || !app.data) return <Skeleton className="h-[30rem] rounded-xl" />;

  const { name, host } = app.data;
  const busy = decide.isPending || decide.isSuccess;
  return (
    <Card className="px-2 py-8 shadow-xl shadow-primary/5">
      <CardContent className="space-y-6">
        {/* Akun user tersambung ke aplikasi tujuan */}
        <div aria-hidden className="flex items-center justify-center">
          <UserAvatar name={user.name} className="size-16 text-2xl ring-4 ring-primary/10" />
          <span className="w-8 border-t-2 border-dashed border-primary/30" />
          <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check className="size-4" />
          </span>
          <span className="w-8 border-t-2 border-dashed border-primary/30" />
          <span className="flex size-16 items-center justify-center rounded-2xl bg-primary text-2xl font-bold text-primary-foreground ring-4 ring-primary/10">
            {name.charAt(0).toUpperCase()}
          </span>
        </div>

        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-balance break-words">Masuk ke {name}</h1>
          <p className="break-all text-muted-foreground">{host}</p>
        </div>

        <div className="flex items-center gap-3 rounded-xl border bg-muted/40 py-3 pr-2 pl-4">
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{user.name}</p>
            <p className="truncate text-muted-foreground">{user.email}</p>
          </div>
          <Button variant="ghost" size="sm" className="text-primary" disabled={busy} onClick={switchAccount}>
            Ganti akun
          </Button>
        </div>

        <ul className="space-y-3">
          <li className="flex gap-3">
            <UserRound className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>{name} akan menerima nama dan email Anda.</span>
          </li>
          <li className="flex gap-3 text-muted-foreground">
            <LockKeyhole className="mt-0.5 size-4 shrink-0" />
            <span>Kata sandi, saldo, dan transaksi tidak dibagikan.</span>
          </li>
        </ul>

        <div className="space-y-2">
          <Button className="h-11 w-full text-base" disabled={busy} onClick={() => decide.mutate(true)}>
            {busy ? (
              <>
                <Loader2 className="animate-spin" /> Memproses...
              </>
            ) : (
              'Izinkan dan lanjutkan'
            )}
          </Button>
          <Button variant="ghost" className="h-11 w-full text-muted-foreground" disabled={busy} onClick={() => decide.mutate(false)}>
            Batal
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
