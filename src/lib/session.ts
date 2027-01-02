import Cookies from 'js-cookie';
import type { UserRole } from '@/types';

// Token disimpan di cookie agar bisa dibaca oleh proxy (route protection).
// Cookie "role" hanya untuk redirect UX; otorisasi tetap dilakukan backend.
const OPTIONS = { sameSite: 'lax' as const };
const REMEMBER_DAYS = 1;

export function getToken() {
  return Cookies.get('token');
}

/**
 * remember = true: cookie bertahan 1 hari walau browser ditutup (sama dengan masa berlaku token 24 jam).
 * remember = false: cookie sesi, hilang saat browser ditutup.
 */
/** Proses verifikasi WhatsApp yang tersimpan di tab (key "wa-...") milik akun sebelumnya; dibuang saat ganti sesi. */
function clearWaVerifications() {
  try {
    Object.keys(sessionStorage)
      .filter((key) => key.startsWith('wa-'))
      .forEach((key) => sessionStorage.removeItem(key));
  } catch {
    // storage tidak tersedia: tidak ada yang perlu dibersihkan
  }
}

export function setSession(token: string, role: UserRole, remember = false) {
  clearWaVerifications();
  const options = remember ? { ...OPTIONS, expires: REMEMBER_DAYS } : OPTIONS;
  Cookies.set('token', token, options);
  Cookies.set('role', role, options);
}

export function clearSession() {
  clearWaVerifications();
  Cookies.remove('token');
  Cookies.remove('role');
}

const LOGIN_RETURN_KEY = 'login-return';
/** Halaman masuk / daftar / lupa kata sandi. `sso` (client ID) ikut dibawa bila user datang dari software lain. */
export const authPath = (path: '/login' | '/register' | '/forgot-password', sso?: string) => (sso ? `${path}?sso=${encodeURIComponent(sso)}` : path);

/** Halaman tujuan setelah login (persetujuan masuk ke software lain), diingat per tab. Hanya diisi path internal. */
export function saveLoginReturn(path: string) {
  try {
    sessionStorage.setItem(LOGIN_RETURN_KEY, path);
  } catch {
    // storage diblokir: setelah login user masuk ke dashboard dan perlu mengulang dari aplikasi asal
  }
}

export function clearLoginReturn() {
  try {
    sessionStorage.removeItem(LOGIN_RETURN_KEY);
  } catch {
    // tidak ada yang tersimpan
  }
}

export function afterLoginPath(role?: string) {
  try {
    return sessionStorage.getItem(LOGIN_RETURN_KEY) ?? homePathFor(role);
  } catch {
    return homePathFor(role);
  }
}

export function homePathFor(role?: string) {
  return role === 'ADMIN' ? '/admin' : role === 'SUBADMIN' ? '/subadmin' : '/dashboard';
}
