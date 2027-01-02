import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthHeading } from '@/features/auth/components/AuthHeading';
import RegisterWa from '@/features/auth/components/RegisterWa';
import { authPath } from '@/lib/session';
import { Logo } from '@/components/shared/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

export const metadata: Metadata = { title: 'Lupa Kata Sandi' };

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ sso?: string | string[] }> }) {
  const params = await searchParams;
  const sso = typeof params.sso === 'string' ? params.sso : '';
  return (
    <main className="relative flex min-h-screen items-center justify-center bg-background p-6 sm:p-10">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm space-y-8">
        <Logo size="lg" />
        <AuthHeading title="Lupa Kata Sandi" description="Verifikasi nomor WhatsApp akun Anda, lalu buat kata sandi baru." sso={sso} />
        <RegisterWa mode="reset" sso={sso} />
        <p className="border-t pt-6 text-sm text-muted-foreground">
          Ingat kata sandi?{' '}
          <Link href={authPath('/login', sso)} className="font-medium text-primary underline-offset-4 hover:underline">
            Masuk
          </Link>
        </p>
      </div>
    </main>
  );
}
