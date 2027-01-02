'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ssoAppQuery } from '@/lib/api/sso';
import { clearLoginReturn } from '@/lib/session';

/**
 * Judul halaman masuk, daftar, dan lupa kata sandi. `sso` (client ID) terisi bila user datang dari software lain,
 * agar jelas ia akan melanjutkan ke mana.
 */
export function AuthHeading({ title, appTitle, description, sso }: { title: string; appTitle?: string; description: string; sso: string }) {
  const { data: app } = useQuery({ ...ssoAppQuery(sso), enabled: !!sso });

  // Tanpa `sso` selalu ke dashboard, walau sebelumnya ada login dari software lain yang ditinggalkan di tab ini
  useEffect(() => {
    if (!sso) clearLoginReturn();
  }, [sso]);

  return (
    <div className="space-y-1.5">
      <h2 className="text-2xl font-semibold tracking-tight">{app && appTitle ? `${appTitle} ${app.name}` : title}</h2>
      <p className="text-sm text-muted-foreground">
        {description}
        {app && ` Setelah selesai, Anda melanjutkan ke ${app.name} (${app.host}).`}
      </p>
    </div>
  );
}
