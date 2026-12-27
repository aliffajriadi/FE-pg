import type { Metadata } from 'next';
import MypgDevices from '@/features/mypg/MypgDevices';

export const metadata: Metadata = { title: 'Perangkat & QRIS' };

export default async function Page({ searchParams }: { searchParams: Promise<{ source?: string | string[] }> }) {
  const { source } = await searchParams;
  const initial = source === 'own' || source === 'gateway' ? source : undefined;
  // key: pilihan dari popup di halaman ini juga harus membuka tab & form yang sesuai
  return <MypgDevices key={initial} initialSource={initial} />;
}
