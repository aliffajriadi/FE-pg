'use client';

import { useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CircleCheck, ImageUp, Keyboard, LoaderCircle, Plus, QrCode } from 'lucide-react';
import { toast } from 'sonner';
import { MYPG_PROVIDER_LABEL, mypgApi, type MypgProvider } from '@/lib/api/mypg';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { decodeQrFromImage, inspectQris } from '@/lib/qris-image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FormField } from '@/components/shared/FormField';
import { SimpleSelect } from '@/components/shared/SimpleSelect';
import { ProviderLogo } from './ProviderLogo';

const PROVIDERS = Object.keys(MYPG_PROVIDER_LABEL) as MypgProvider[];
const PROVIDER_OPTIONS = PROVIDERS.map((value) => ({
  value,
  label: (
    <span className="flex items-center gap-2">
      <ProviderLogo provider={value} className="h-6 w-12" /> {MYPG_PROVIDER_LABEL[value]}
    </span>
  ),
}));

type Method = 'image' | 'text';
const METHOD_OPTIONS = [
  { value: 'image', icon: ImageUp, text: 'Unggah gambar QRIS' },
  { value: 'text', icon: Keyboard, text: 'Isi teks QRIS sendiri' },
].map(({ value, icon: Icon, text }) => ({
  value,
  label: (
    <span className="flex items-center gap-2">
      <Icon className="size-4 text-primary" /> {text}
    </span>
  ),
}));

const qrisSchema = z.object({
  name: z.string().trim().min(1, 'Nama wajib diisi'),
  provider: z.enum(['DANA', 'SHOPEEPAY', 'GOPAY']),
  qrisString: z.string().trim().min(20, 'Tempel teks QRIS lengkap'),
});
type QrisForm = z.infer<typeof qrisSchema>;
const EMPTY: QrisForm = { name: '', provider: 'DANA', qrisString: '' };

export function AddQrisDialog({ defaultOpen }: { defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [method, setMethod] = useState<Method>('image');
  const [reading, setReading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const form = useForm<QrisForm>({ resolver: zodResolver(qrisSchema), defaultValues: EMPTY });
  const { errors } = form.formState;
  const hasQris = !!useWatch({ control: form.control, name: 'qrisString' });
  const mutation = useApiMutation(mypgApi.createQris, {
    invalidate: [['mypg-qris'], ['mypg-summary']],
    onSuccess: () => setOpen(false),
  });
  const busy = reading || mutation.isPending;

  function changeMethod(next: Method) {
    form.reset(EMPTY);
    setMethod(next);
  }

  /** Isi nama dan aplikasi penerima dari isi QRIS. Nama yang sudah diketik tidak ditimpa. */
  function autofill(qrisString: string) {
    const { provider, merchantName } = inspectQris(qrisString);
    if (provider) form.setValue('provider', provider);
    if (merchantName && !form.getValues('name')) form.setValue('name', merchantName, { shouldValidate: true });
    return provider;
  }

  // Baca QR dari gambar. Bila nama & aplikasi penerima berhasil dikenali, langsung disimpan.
  async function handleImage(file: File | undefined) {
    if (!file) return;
    setReading(true);
    try {
      const qrisString = await decodeQrFromImage(file);
      form.setValue('qrisString', qrisString);
      const provider = autofill(qrisString);
      const name = form.getValues('name').trim();
      if (provider && name) mutation.mutate({ name, provider, qrisString });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal membaca gambar');
    } finally {
      setReading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  return (
    <>
      <Button
        size="sm"
        onClick={() => {
          changeMethod('image');
          setOpen(true);
        }}
      >
        <Plus /> Tambah QRIS
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
          <DialogHeader className="flex-row items-center gap-3 pr-8">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <QrCode className="size-5" />
            </span>
            <div className="min-w-0 space-y-1.5">
              <DialogTitle>Tambah QRIS</DialogTitle>
              <DialogDescription>Pakai QRIS statis toko Anda sendiri.</DialogDescription>
            </div>
          </DialogHeader>

          <form onSubmit={form.handleSubmit((data) => mutation.mutate(data))} className="min-w-0 space-y-4">
            <FormField label="Cara menambahkan" htmlFor="qris-method">
              <SimpleSelect id="qris-method" value={method} onValueChange={(v) => changeMethod(v as Method)} options={METHOD_OPTIONS} />
            </FormField>

            {method === 'image' ? (
              <>
                <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={(e) => handleImage(e.target.files?.[0])} />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => fileInput.current?.click()}
                  className="flex w-full flex-col items-center gap-3 rounded-xl border-2 border-dashed border-primary/30 bg-primary/5 px-4 py-7 text-center transition-colors outline-none hover:border-primary/60 hover:bg-primary/10 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-70"
                >
                  <span
                    className={`flex size-12 items-center justify-center rounded-full bg-background shadow-sm ${hasQris && !busy ? 'text-emerald-600' : 'text-primary'}`}
                  >
                    {busy ? <LoaderCircle className="size-6 animate-spin" /> : hasQris ? <CircleCheck className="size-6" /> : <ImageUp className="size-6" />}
                  </span>
                  <span className="space-y-1">
                    <span className="block font-semibold">
                      {reading ? 'Membaca QR...' : mutation.isPending ? 'Menyimpan...' : hasQris ? 'QR terbaca' : 'Unggah Gambar QRIS'}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {hasQris && !busy ? 'Klik untuk mengganti gambar' : 'JPG, PNG, atau WEBP · maks 10 MB'}
                    </span>
                  </span>
                </button>
                {!hasQris && (
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
                    Mendukung
                    {PROVIDERS.map((p) => (
                      <span key={p}>
                        <ProviderLogo provider={p} className="h-7 w-14" />
                        <span className="sr-only">{MYPG_PROVIDER_LABEL[p]}</span>
                      </span>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <FormField
                label="Teks QRIS"
                htmlFor="qris-string"
                error={errors.qrisString?.message}
                hint="Diawali 000201. Nama dan aplikasi penerima terisi otomatis bila dikenali."
              >
                <Textarea
                  id="qris-string"
                  rows={4}
                  className="max-h-40 font-mono text-xs"
                  placeholder="00020101021126..."
                  {...form.register('qrisString', { onChange: (e) => autofill(e.target.value.trim()) })}
                />
              </FormField>
            )}

            {(method === 'text' || (hasQris && !busy)) && (
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Nama" htmlFor="qris-name" error={errors.name?.message}>
                  <Input id="qris-name" maxLength={100} placeholder="Contoh: Toko Utama" {...form.register('name')} />
                </FormField>
                <FormField label="Aplikasi Penerima" htmlFor="qris-provider" hint="Pastikan sesuai aplikasi QRIS Anda.">
                  <Controller
                    control={form.control}
                    name="provider"
                    render={({ field }) => (
                      <SimpleSelect id="qris-provider" value={field.value} onValueChange={(v) => field.onChange(v || 'DANA')} options={PROVIDER_OPTIONS} />
                    )}
                  />
                </FormField>
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Batal
              </Button>
              {(method === 'text' || hasQris) && (
                <Button type="submit" disabled={busy}>
                  {mutation.isPending ? 'Menyimpan...' : 'Simpan QRIS'}
                </Button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
