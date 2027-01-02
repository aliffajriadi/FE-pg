import { API_URL } from '@/lib/api/client';
import { HTTP_CODES, LIVE_DOCS, VERIFY_NODE, VERIFY_PHP } from './content';
import { LOGIN_DOCS } from './content-login';
import { MYPG_DOCS } from './content-mypg';

const code = (text: string, lang = '') => `\`\`\`${lang}\n${text}\n\`\`\``;
const list = (items: string[]) => items.map((item, i) => `${i + 1}. ${item}`).join('\n');
const table = (head: string[], rows: string[][]) =>
  [head, head.map(() => '---'), ...rows].map((row) => `| ${row.map((cell) => cell.replaceAll('|', '\\|')).join(' | ')} |`).join('\n');

/** Dokumentasi API dalam Markdown untuk ditempel ke AI. Isinya dari data yang sama dengan halaman ApiDocs. */
export function docsMarkdown(variant: 'live' | 'mypg') {
  const mypg = variant === 'mypg';
  const docs = mypg ? MYPG_DOCS : LIVE_DOCS;
  const baseUrl = `${API_URL}${docs.apiPath.replace(/^\/api/, '')}`;
  const origin = API_URL.replace(/\/api$/, '');
  const pk = docs.keyPrefix;

  const rules = [
    `Panggil API hanya dari server. Simpan API Key (\`${pk}_live_...\`) dan Secret webhook di environment variable, jangan di kode frontend.`,
    'Kirim ID order Anda sebagai `externalId`, dan simpan `invoiceCode` dari response.',
    'Tampilkan `totalAmount` ke pelanggan, bukan `amount`.',
    'Proses pesanan hanya setelah webhook dengan signature valid dan `status: "completed"`, atau setelah endpoint sync mengembalikan `paymentStatus: "PAID"`. Jangan percaya status dari browser pelanggan.',
    'Buat pemrosesan webhook idempotent: satu `invoiceCode` hanya boleh diproses sekali walau webhook datang lebih dari sekali.',
    'Hitung signature dari body mentah request, lalu balas HTTP 200 dalam 10 detik.',
    ...(mypg
      ? [
          'Cek `payment_type`. `"qris"`: tampilkan `payment_number` sebagai QR. `"link"`: `payment_number` bernilai null, arahkan pelanggan ke `paymentUrl`.',
          'Pakai `expiresIn` (sisa detik) untuk hitung mundur, jangan mengasumsikan durasi tetap.',
          'Di detail invoice dan sync, string QRIS ada di field `paymentNumber` (bukan `payment_number`).',
        ]
      : []),
    `Uji dulu dengan key sandbox \`${pk}_test_...\` sebelum memakai key live.`,
  ];

  const endpoints = docs.endpoints.map((ep) =>
    [
      `### ${ep.method} ${ep.path}`,
      `${ep.summary}. URL lengkap: \`${origin}${ep.path}\``,
      ep.body && table(['Field', 'Tipe', 'Wajib', 'Keterangan'], ep.body.map((f) => [`\`${f.field}\``, f.type, f.required ? 'Ya' : 'Tidak', f.desc])),
      ep.warning && `> **Perhatian:** ${ep.warning}`,
      ep.request && `Contoh request:\n\n${code(ep.request, 'json')}`,
      `Contoh response:\n\n${code(ep.response, 'json')}`,
      ep.note && `> ${ep.note}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
  );

  return `${[
    `# ${docs.title}`,
    docs.tagline,
    `- Base URL: \`${baseUrl}\`\n- Format: JSON (\`Content-Type: application/json\`)\n- Autentikasi: header \`x-api-key: ${pk}_live_xxxx\` di semua request`,
    `## Aturan integrasi (wajib diikuti)\n\n${list(rules)}`,
    `## Panduan awal\n\n${list(docs.startSteps)}`,
    `## Proyek\n\n${docs.projectsDesc}\n\n> ${docs.projectsNote}`,
    `## Format response dan error\n\n${code('{ "success": true, "data": { ... } }\n{ "success": false, "message": "Pesan error" }')}\n\n${table(['HTTP', 'Arti'], HTTP_CODES)}`,
    `## Endpoint invoice\n\n${endpoints.join('\n\n')}`,
    `## Sandbox\n\n${docs.sandboxWhere} Endpoint, request, dan response sama dengan live; cukup ganti key. Data live dan sandbox saling terpisah, dan webhook sandbox didaftarkan terpisah.\n\n${table(
      ['', 'Live', 'Sandbox'],
      [
        ['API Key', `\`${pk}_live_...\``, `\`${pk}_test_...\``],
        ['Kode invoice', '`INV-...`', '`SBX-...`'],
        ...docs.sandboxRows,
        ['Webhook', 'Ke webhook live', 'Hanya ke webhook sandbox'],
        ['Penyimpanan', 'Permanen', 'Dihapus otomatis setelah 7 hari'],
      ],
    )}`,
    `### Simulasi pembayaran\n\n${code(
      `curl -X POST ${baseUrl}/sandbox/invoices/SBX-1700000000000-AB12/simulate \\\n  -H "Content-Type: application/json" \\\n  -H "x-api-key: ${pk}_test_xxxx" \\\n  -d '{"status":"paid"}'`,
      'bash',
    )}\n\nNilai \`status\`: \`paid\`, \`failed\`, atau \`expired\`. Webhook sandbox ikut terkirim dengan event \`payment.<status>\`, field tambahan \`sandbox: true\`, dan header \`X-Webhook-Mode: sandbox\`.`,
    `## Webhook\n\n${list(docs.webhookSteps)}\n\n${table(
      ['Header', 'Nilai'],
      [
        ['`X-Webhook-Event`', '`payment.paid` atau `payment.test`'],
        ['`X-Webhook-Signature`', 'HMAC-SHA256 (hex) dari body, memakai Secret webhook'],
      ],
    )}`,
    `### Payload\n\n${code(docs.webhookPayload, 'jsonc')}`,
    `### Verifikasi signature\n\nNode.js:\n\n${code(VERIFY_NODE, 'js')}\n\nPHP:\n\n${code(VERIFY_PHP, 'php')}`,
    `## Status pembayaran (\`paymentStatus\`)\n\n${table(['Status', 'Keterangan'], docs.paymentStatuses.map(([s, d]) => [`\`${s}\``, d]))}`,
  ].join('\n\n')}\n`;
}

/** Dokumentasi "Masuk dengan Autoko" dalam Markdown. */
export function loginDocsMarkdown() {
  const sections = LOGIN_DOCS.sections.map((s) =>
    [
      `## ${s.title}`,
      s.desc,
      s.steps && list(s.steps),
      ...(s.code ?? []).map((c) => `${c.title}:\n\n${code(c.text, c.lang)}`),
      s.table && table(s.table.head, s.table.rows),
      s.warning && `> **Perhatian:** ${s.warning}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
  );
  return `${[`# ${LOGIN_DOCS.title}`, LOGIN_DOCS.tagline, ...sections].join('\n\n')}\n`;
}

/** Response file .md, dibuka langsung di browser atau dibaca AI lewat URL. */
export const textMarkdown = (text: string) => new Response(text, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });

export const markdownResponse = (variant: 'live' | 'mypg') => textMarkdown(docsMarkdown(variant));
