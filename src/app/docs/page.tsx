import type { Metadata } from 'next';
import ApiDocs from '@/features/docs/ApiDocs';
import { MypgOnlyRedirect } from '@/features/docs/MypgOnlyRedirect';

export const metadata: Metadata = { title: 'Dokumentasi API' };

export default function DocsPage() {
  return (
    <>
      <MypgOnlyRedirect />
      <ApiDocs />
    </>
  );
}
