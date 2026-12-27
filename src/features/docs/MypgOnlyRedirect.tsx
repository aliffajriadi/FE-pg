'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { authApi } from '@/lib/api/auth';
import { getToken } from '@/lib/session';

/** Merchant yang akses Live-nya dimatikan diarahkan ke dokumentasi MyPG. Pengunjung tanpa login tetap melihat halaman ini. */
export function MypgOnlyRedirect() {
  const router = useRouter();
  useEffect(() => {
    if (!getToken()) return;
    authApi
      .getMe()
      .then(({ data: { store } }) => {
        if (store?.mypgEnabled && store.liveEnabled === false) router.replace('/docs/mypg');
      })
      .catch(() => {});
  }, [router]);
  return null;
}
