import type { Metadata } from 'next';
import SsoConsent from '@/features/auth/components/SsoConsent';
import { Logo } from '@/components/shared/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

export const metadata: Metadata = { title: 'Masuk ke Aplikasi' };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? '';

export default async function SsoPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  return (
    <main className="relative flex min-h-screen items-center justify-center bg-background p-6 sm:p-10">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md space-y-8">
        <Logo size="lg" />
        <SsoConsent clientId={first(params.client_id)} state={first(params.state)} />
      </div>
    </main>
  );
}
