import type { Metadata } from 'next';
import AdminMypgOverview from '@/features/admin/mypg/AdminMypgOverview';

export const metadata: Metadata = { title: 'Ikhtisar MyPG' };

export default function AdminMypgOverviewPage() {
  return <AdminMypgOverview />;
}
