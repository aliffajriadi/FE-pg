import type { Metadata } from 'next';
import LoginDocs from '@/features/docs/LoginDocs';

export const metadata: Metadata = { title: 'Dokumentasi Masuk dengan Autoko' };

export default function LoginDocsPage() {
  return <LoginDocs />;
}
