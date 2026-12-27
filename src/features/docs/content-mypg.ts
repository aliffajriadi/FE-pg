// Dokumentasi API MyPG: struktur & format sama dengan API live, dengan base path /api/mypg/v1.
import { ENDPOINTS, PAYMENT_STATUSES, WEBHOOK_PAYLOAD, type DocsVariant, type Endpoint } from './content';

const toMypg = (text: string) =>
  text
    .replaceAll('/api/v1', '/api/mypg/v1')
    .replaceAll('"platformFee": 500', '"platformFee": 0')
    .replaceAll('"totalAmount": 150500', '"totalAmount": 150001')
    .replaceAll('https://pay.pakasir.com/checkout/xxx', 'https://domain-anda.com/pay/mypg/INV-1722345678901-A3F2');

const ENDPOINT_NOTES: Record<string, Partial<Endpoint>> = {
  'create-invoice': {
    warning:
      'Lisensi MyPG harus aktif. Jika masa aktif habis, endpoint ini mengembalikan HTTP 402. Invoice sandbox (mp_test_) tetap bisa dibuat tanpa lisensi.',
    note: 'platformFee berisi biaya admin dari aturan Biaya Admin di Pengaturan MyPG (0 bila tidak ada aturan yang cocok); biaya ini dibayar pelanggan dan masuk ke QRIS Anda. totalAmount = amount + platformFee + kode unik. Kode unik membuat total lebih besar beberapa rupiah ( maksimal +999, bisa diatur di Pengaturan MyPG) agar setiap invoice yang menunggu punya total berbeda dan pembayaran dikenali otomatis. Tampilkan totalAmount ke pelanggan, atau arahkan ke paymentUrl. Field payment_number berisi QRIS dinamis dari QRIS milik Anda. Bila sumber QRIS yang dipakai adalah payment gateway (Pixpayz atau PGLeRoi), bentuk response dan webhook tetap sama: payment_number tetap string QRIS, platformFee sudah termasuk biaya gateway, tidak ada kode unik, dan masa berlaku mengikuti gateway. Masa berlaku invoice bisa berbeda-beda (diatur di Pengaturan MyPG, dan dipersingkat jadi 5 menit bila deteksi Shopee otomatis aktif): pakai expiresIn (sisa detik) dan serverTime untuk hitung-mundur dan jadwal pengecekan di sisi klien, jangan mengasumsikan durasi tetap. Cek payment_type sebelum menampilkan pembayaran: "qris" berarti tampilkan payment_number sebagai QR; "link" (Saweria) berarti payment_number bernilai null, jadi arahkan pelanggan ke paymentUrl. Halaman itu menampilkan nominal, payment_code yang wajib ditulis di pesan donasi, dan tombol ke payment_link. Ketiga field ini juga ada di detail invoice, sync, dan webhook.',
  },
  'sync-invoice': {
    summary: 'Ambil status terbaru invoice',
    note: 'Status invoice MyPG diperbarui otomatis saat notifikasi pembayaran masuk di HP Anda. Untuk invoice payment gateway, endpoint ini mengecek status ke gateway lebih dulu. Endpoint ini mengembalikan status terkini (tersedia agar kompatibel dengan API live).',
  },
};

export const MYPG_ENDPOINTS: Endpoint[] = ENDPOINTS.map((ep) => ({
  ...ep,
  path: toMypg(ep.path),
  response: toMypg(ep.response)
    .replace('"payment_number": "00020101...",', '"payment_number": "00020101...",\n    "payment": "mypg",\n    "payment_type": "qris",\n    "payment_link": null,\n    "payment_code": null,')
    .replace(
      '"expiredAt": "2025-07-31T23:00:00.000Z"',
      '"expiredAt": "2025-07-31T23:00:00.000Z",\n    "expiresIn": 300,\n    "serverTime": "2025-07-31T22:55:00.000Z"',
    ),
  ...(ep.request && { request: toMypg(ep.request) }),
  ...(ep.body && {
    body: ep.body.map((f) => (f.field === 'method' ? { ...f, desc: 'Metode pembayaran. Saat ini hanya qris' } : f)),
  }),
  ...ENDPOINT_NOTES[ep.id],
}));

export const MYPG_DOCS: DocsVariant = {
  title: 'Dokumentasi API MyPG',
  tagline: 'Terima pembayaran langsung ke QRIS milik Anda sendiri, terdeteksi otomatis dari notifikasi HP.',
  apiPath: '/api/mypg/v1',
  keyPrefix: 'mp',
  startSteps: [
    'Login ke Dashboard, pilih Panel MyPG (tersedia jika akses MyPG sudah diaktifkan admin).',
    'Buka Billing dan masukkan kode lisensi MyPG dari admin untuk mengaktifkan masa aktif.',
    'Buka Perangkat & QRIS: tambahkan QRIS DANA Bisnis, ShopeePay, atau GoPay milik Anda, atau hubungkan payment gateway (Pixpayz, PGLeRoi, atau Saweria).',
    'Bila memakai QRIS sendiri: daftarkan HP penerima, pasang APK pelacak notifikasi, lalu isi URL Server dan API Key perangkat di APK.',
    'Buka Integrasi API: buat proyek (langsung aktif), tambahkan API Key MyPG dan Webhook.',
    'Panggil POST /api/mypg/v1/invoices dengan API Key di header x-api-key.',
    'Terima notifikasi lewat webhook dan verifikasi header X-Webhook-Signature.',
  ],
  endpoints: MYPG_ENDPOINTS,
  webhookSteps: [
    'Pelanggan membayar total invoice ke QRIS Anda.',
    'Aplikasi DANA Bisnis / ShopeePay / GoPay di HP Anda menampilkan notifikasi uang masuk.',
    'APK meneruskan notifikasi ke server kami, lalu nominalnya dicocokkan dengan invoice yang menunggu.',
    'Server memperbarui status invoice menjadi PAID.',
    'Server mengirim POST request ke semua Webhook MyPG aktif milik proyek yang membuat invoice.',
    'Endpoint Anda harus merespons HTTP 200 dalam 10 detik.',
  ],
  webhookPayload: toMypg(WEBHOOK_PAYLOAD).replace(
    '"completed_at": "2025-07-31T15:30:00.000Z",',
    '"completed_at": "2025-07-31T15:30:00.000Z",\n  "payment_type": "qris",\n  "payment_link": null,\n  "payment_code": null,',
  ),
  paymentStatuses: PAYMENT_STATUSES.filter(([s]) => s !== 'REFUNDED' && s !== 'PENDING').map(([s, d]) => [
    s,
    s === 'PAID'
      ? 'Pembayaran terdeteksi dari notifikasi HP Anda, atau ditandai lunas manual oleh merchant. Dana masuk langsung ke akun QRIS Anda'
      : s === 'EXPIRED'
        ? 'Invoice tidak dibayar sampai batas waktu (default 24 jam, diatur di Pengaturan MyPG). Webhook payment.expired bisa diaktifkan di Pengaturan'
        : d,
  ]),
  projectsDesc:
    'Proyek MyPG dibuat langsung dari Panel MyPG tanpa pengajuan. Buat satu proyek untuk tiap aplikasi atau bot; notifikasi hanya dikirim ke webhook di proyek yang sama dengan API Key yang dipakai.',
  projectsNote:
    'API Key MyPG (mp_...) hanya berlaku di /api/mypg/v1, dan API Key live (pk_...) tidak berlaku di MyPG. Data, webhook, dan riwayatnya sepenuhnya terpisah.',
  sandboxWhere: 'Buat API Key sandbox di Panel MyPG (menu Sandbox).',
  sandboxRows: [
    ['Pembayaran', 'QRIS milik Anda, terdeteksi dari notifikasi HP', 'Halaman bayar palsu, tidak bisa dibayar'],
    ['Dana', 'Masuk langsung ke akun QRIS Anda', 'Tidak ada uang yang berpindah'],
  ],
};
