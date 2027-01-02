// Dokumentasi "Masuk dengan Autoko". Dipakai halaman LoginDocs dan versi Markdown-nya.
import { API_URL } from '@/lib/api/client';

const SITE_URL = 'https://www.akuqris.com';
const TOKEN_URL = `${API_URL}/sso/token`;

export interface DocSection {
  id: string;
  title: string;
  desc?: string;
  steps?: string[];
  table?: { head: string[]; rows: string[][] };
  code?: { title: string; lang: string; text: string }[];
  warning?: string;
}

export const LOGIN_NODE = `// Express + express-session. Butuh Node.js 18 ke atas.
import crypto from 'node:crypto';

app.get('/auth/akuqris', (req, res) => {
  const state = crypto.randomBytes(16).toString('hex');
  req.session.akuqrisState = state;
  const query = new URLSearchParams({ client_id: process.env.AKUQRIS_CLIENT_ID, state });
  res.redirect(\`${SITE_URL}/sso?\${query}\`);
});

app.get('/auth/akuqris/callback', async (req, res) => {
  const { code, state, error } = req.query;
  const expected = req.session.akuqrisState;
  delete req.session.akuqrisState;

  if (!expected || state !== expected) return res.status(400).send('Sesi login tidak valid, silakan ulangi.');
  if (error) return res.redirect('/login');

  try {
    const response = await fetch('${TOKEN_URL}', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: process.env.AKUQRIS_CLIENT_ID,
        client_secret: process.env.AKUQRIS_CLIENT_SECRET,
        code,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message);

    // Ganti dengan kode Anda: cari user lewat akuqris_id, buat bila belum ada
    const user = await findOrCreateUser({ akuqrisId: result.data.id, name: result.data.name, email: result.data.email });

    // ID sesi diganti saat login agar sesi lama tidak bisa dibajak
    req.session.regenerate((err) => {
      if (err) return res.status(500).send('Gagal membuat sesi.');
      req.session.userId = user.id;
      res.redirect('/');
    });
  } catch (err) {
    console.error('Login Autoko gagal:', err.message);
    res.status(502).send('Login gagal, silakan ulangi.');
  }
});`;

export const LOGIN_PHP = `<?php
// login.php: tujuan tombol "Masuk dengan Autoko"
session_start();
$_SESSION['akuqris_state'] = bin2hex(random_bytes(16));
header('Location: ${SITE_URL}/sso?' . http_build_query([
    'client_id' => getenv('AKUQRIS_CLIENT_ID'),
    'state' => $_SESSION['akuqris_state'],
]));
exit;`;

export const CALLBACK_PHP = `<?php
// callback.php: alamat callback yang didaftarkan
session_start();
$expected = $_SESSION['akuqris_state'] ?? '';
unset($_SESSION['akuqris_state']);

$state = $_GET['state'] ?? '';
if ($expected === '' || !is_string($state) || !hash_equals($expected, $state)) {
    http_response_code(400);
    exit('Sesi login tidak valid, silakan ulangi.');
}
if (isset($_GET['error'])) {
    header('Location: /login');
    exit;
}

$ch = curl_init('${TOKEN_URL}');
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 10,
    CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
    CURLOPT_POSTFIELDS => json_encode([
        'client_id' => getenv('AKUQRIS_CLIENT_ID'),
        'client_secret' => getenv('AKUQRIS_CLIENT_SECRET'),
        'code' => $_GET['code'] ?? '',
    ]),
]);
$result = json_decode((string) curl_exec($ch), true);
if (curl_getinfo($ch, CURLINFO_HTTP_CODE) !== 200 || empty($result['data']['id'])) {
    http_response_code(502);
    exit('Login gagal, silakan ulangi.');
}

// Ganti dengan kode Anda: cari user lewat akuqris_id, buat bila belum ada
$user = find_or_create_user($result['data']['id'], $result['data']['name'], $result['data']['email']);

session_regenerate_id(true);
$_SESSION['user_id'] = $user['id'];
header('Location: /');
exit;`;

export const LOGIN_DOCS = {
  title: 'Masuk dengan Autoko',
  tagline: 'Pakai akun Autoko untuk login di website lain, tanpa daftar ulang.',
  sections: [
    {
      id: 'rules',
      title: 'Aturan Wajib',
      steps: [
        'Cocokkan user dengan id dari Autoko, jangan dengan email. Email di Autoko tidak diverifikasi, jadi mencocokkan akun lewat email membuat orang lain bisa mengambil alih akun.',
        'Buat state acak untuk setiap login, simpan di sesi, lalu tolak callback bila state tidak sama.',
        'Tukar code dari server, bukan dari browser. Simpan client_secret di environment variable dan jangan pernah mengirimnya ke frontend.',
        'Buat sesi login sendiri setelah data user diterima. Autoko tidak memberikan access token atau refresh token.',
        'Jangan memakai library OAuth/OpenID bawaan (misalnya provider generik NextAuth atau Socialite) tanpa penyesuaian: alurnya mirip OAuth, tetapi endpoint token langsung mengembalikan data user.',
      ],
    },
    {
      id: 'setup',
      title: 'Persiapan',
      desc: 'Dilakukan sekali oleh admin Autoko untuk setiap website.',
      steps: [
        'Buka Admin > Aplikasi Eksternal, lalu tambah atau pilih aplikasi.',
        'Di bagian "Masuk dengan Autoko", isi Alamat Callback, misalnya https://toko.com/auth/akuqris/callback, lalu simpan.',
        'Klik Buat Secret dan salin nilainya. Secret hanya tampil sekali.',
        'Simpan Client ID dan Client Secret di environment variable server website: AKUQRIS_CLIENT_ID dan AKUQRIS_CLIENT_SECRET.',
      ],
      warning: 'Satu aplikasi hanya punya satu alamat callback. Untuk development, daftarkan aplikasi terpisah dengan callback http://localhost:...; selain localhost wajib https.',
    },
    {
      id: 'flow',
      title: 'Alur Login',
      steps: [
        'User klik tombol "Masuk dengan Autoko". Server Anda membuat state, menyimpannya di sesi, lalu mengarahkan browser ke halaman persetujuan.',
        'User login di Autoko bila belum, lalu memilih Izinkan atau Batal.',
        'Browser kembali ke alamat callback membawa code dan state, atau error dan state bila user memilih Batal.',
        'Server Anda mencocokkan state, lalu menukar code dengan data user.',
        'Server Anda mencari atau membuat user berdasarkan id, lalu membuat sesi login.',
      ],
    },
    {
      id: 'authorize',
      title: 'Halaman Persetujuan',
      desc: 'Arahkan browser user ke alamat ini (bukan dipanggil lewat fetch).',
      code: [{ title: 'Alamat', lang: '', text: `${SITE_URL}/sso?client_id=toko-saya&state=STATE_ACAK` }],
      table: {
        head: ['Parameter', 'Wajib', 'Keterangan'],
        rows: [
          ['client_id', 'Ya', 'Slug aplikasi di Aplikasi Eksternal'],
          ['state', 'Ya', 'Teks acak dari server Anda, maksimal 500 karakter. Dikirim balik apa adanya'],
        ],
      },
    },
    {
      id: 'callback',
      title: 'Callback',
      desc: 'Browser user kembali ke alamat callback terdaftar dengan parameter berikut.',
      code: [
        { title: 'User mengizinkan', lang: '', text: 'https://toko.com/auth/akuqris/callback?state=STATE_ACAK&code=KODE' },
        { title: 'User membatalkan', lang: '', text: 'https://toko.com/auth/akuqris/callback?state=STATE_ACAK&error=access_denied' },
      ],
    },
    {
      id: 'token',
      title: 'Tukar Code dengan Data User',
      desc: 'Dipanggil dari server. Code berlaku 1 menit dan hanya bisa dipakai sekali.',
      code: [
        {
          title: 'Request',
          lang: 'bash',
          text: `curl -X POST ${TOKEN_URL} \\
  -H "Content-Type: application/json" \\
  -d '{"client_id":"toko-saya","client_secret":"sso_xxxx","code":"KODE"}'`,
        },
        {
          title: 'Response',
          lang: 'json',
          text: `{
  "success": true,
  "data": {
    "id": 12,
    "name": "Budi Santoso",
    "email": "budi@contoh.com"
  }
}`,
        },
      ],
      table: {
        head: ['Field', 'Tipe', 'Keterangan'],
        rows: [
          ['id', 'integer', 'ID tetap user di Autoko. Simpan di kolom unik, misalnya akuqris_id'],
          ['name', 'string', 'Nama user, bisa berubah'],
          ['email', 'string', 'Email user, bisa berubah dan tidak diverifikasi'],
        ],
      },
    },
    {
      id: 'errors',
      title: 'Error',
      desc: 'Bentuk response: { "success": false, "message": "Pesan error" }',
      table: {
        head: ['HTTP', 'Arti'],
        rows: [
          ['400', 'Code salah, sudah dipakai, atau lewat 1 menit. Minta user mengulang login'],
          ['401', 'client_secret salah'],
          ['403', 'Akun user nonaktif'],
          ['404', 'client_id salah, aplikasi nonaktif, atau callback/secret belum diisi'],
          ['429', 'Lebih dari 300 permintaan per menit dari satu IP'],
          ['500', 'Gangguan di server Autoko'],
        ],
      },
    },
    { id: 'example-node', title: 'Contoh Node.js', code: [{ title: 'Express', lang: 'js', text: LOGIN_NODE }] },
    {
      id: 'example-php',
      title: 'Contoh PHP',
      code: [
        { title: 'login.php', lang: 'php', text: LOGIN_PHP },
        { title: 'callback.php', lang: 'php', text: CALLBACK_PHP },
      ],
    },
    {
      id: 'limits',
      title: 'Batasan',
      steps: [
        'Semua akun Autoko (merchant, sub admin, admin) bisa dipakai dan diperlakukan sama. Role tidak dikirim, jadi hak admin di website Anda harus diatur sendiri.',
        'Data yang dibagikan hanya id, nama, dan email. Saldo, transaksi, dan nomor WhatsApp tidak tersedia.',
        'Logout atau penonaktifan akun di Autoko tidak mengakhiri sesi di website Anda. Batasi masa berlaku sesi sesuai kebutuhan.',
      ],
    },
  ] as DocSection[],
};
