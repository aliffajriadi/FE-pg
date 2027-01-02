'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ssoApi, ssoAppQuery } from '@/lib/api/sso';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { authPath, clearLoginReturn, getToken, homePathFor, saveLoginReturn } from '@/lib/session';
import { cn } from '@/lib/utils';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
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
  const isMerchant = user?.role === 'MERCHANT';
  const needsProfile = isMerchant && user.profileCompleted === false;
  const needsPhone = isMerchant && user.phone === null && !me?.store?.waOptional;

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

  const error = (!state && 'Link masuk tidak lengkap. Ulangi dari aplikasi asal.') || app.error?.message || (user && !isMerchant && 'Hanya akun merchant yang bisa dipakai masuk ke aplikasi lain.') || (!user && getToken() && meError?.message);
  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Tidak bisa masuk</CardTitle>
          <CardDescription>{error}</CardDescription>
        </CardHeader>
        {user && (
          <CardContent>
            {!app.error && state ? (
              <Button variant="outline" className="w-full" onClick={switchAccount}>
                Ganti Akun
              </Button>
            ) : (
              <Link href={homePathFor(user.role)} className={cn(buttonVariants({ variant: 'outline' }), 'w-full')}>
                Ke Dashboard
              </Link>
            )}
          </CardContent>
        )}
      </Card>
    );
  }
  if (!user || !app.data) return <Skeleton className="h-64 rounded-xl" />;

  const busy = decide.isPending || decide.isSuccess;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Masuk ke {app.data.name}</CardTitle>
        <CardDescription>
          {app.data.name} ({app.data.host}) akan menerima nama dan email Anda. Kata sandi, saldo, dan transaksi tidak dibagikan.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-lg border bg-muted/50 px-3 py-2 text-sm">
          <p className="font-medium">{user.name}</p>
          <p className="break-all text-muted-foreground">{user.email}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" disabled={busy} onClick={() => decide.mutate(false)}>
            Batal
          </Button>
          <Button disabled={busy} onClick={() => decide.mutate(true)}>
            {busy ? 'Memproses...' : 'Izinkan'}
          </Button>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full"
          disabled={busy}
          onClick={switchAccount}
        >
          Ganti akun
        </Button>
      </CardContent>
    </Card>
  );
}
