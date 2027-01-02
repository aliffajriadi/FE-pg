import type { Metadata } from 'next';
import { FormPattern } from '@/features/auth/components/FormPattern';
import SsoConsent from '@/features/auth/components/SsoConsent';
import { Logo } from '@/components/shared/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

export const metadata: Metadata = { title: 'Masuk ke Aplikasi' };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? '';

export default async function SsoPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-16 sm:p-10">
      <FormPattern />
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md space-y-6">
        <Logo size="lg" className="flex justify-center" />
        <SsoConsent clientId={first(params.client_id)} state={first(params.state)} />
      </div>
    </main>
  );
}
