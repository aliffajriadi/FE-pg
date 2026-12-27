'use client';

import { useState } from 'react';
import { Check, FileText, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Button, buttonVariants } from '@/components/ui/button';

/** Salin seluruh dokumentasi sebagai Markdown untuk ditempel ke AI, atau buka file .md-nya. */
export function CopyForAi({ markdown, href }: { markdown: string; href: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success('Dokumentasi disalin. Tempel ke ChatGPT, Claude, atau AI lain.');
    } catch {
      toast.error('Gagal menyalin. Buka versi .md lalu salin dari sana.');
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" onClick={copy}>
        {copied ? <Check /> : <Sparkles />} {copied ? 'Tersalin' : 'Salin untuk AI'}
      </Button>
      <a href={href} target="_blank" rel="noreferrer" className={buttonVariants({ variant: 'outline' })}>
        <FileText /> Buka versi .md
      </a>
      <p className="text-xs text-muted-foreground">Tempel ke AI, lalu minta dibuatkan integrasinya.</p>
    </div>
  );
}
