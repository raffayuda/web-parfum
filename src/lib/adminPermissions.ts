export type AdminMenuPermission =
  | 'overview'
  | 'catalog'
  | 'gallery'
  | 'hero-carousel'
  | 'faq'
  | 'scent-finder'
  | 'settings'
  | 'orders'
  | 'customers'
  | 'members'
  | 'certificates'
  | 'profile'
  | 'backups'
  | 'visual-editor';

export interface AdminPermissionOption {
  id: AdminMenuPermission;
  label: string;
  group: string;
  description: string;
}

export const ADMIN_MENU_PERMISSIONS: AdminPermissionOption[] = [
  {
    id: 'overview',
    label: 'Ringkasan / Dashboard',
    group: 'Ikhtisar',
    description: 'Statistik penjualan, ringkasan pesanan & pintasan cepat.',
  },
  {
    id: 'catalog',
    label: 'Katalog Parfum & Stok',
    group: 'Produk & Toko',
    description: 'Tambah, ubah, hapus, dan atur stok produk parfum.',
  },
  {
    id: 'gallery',
    label: 'Galeri & Dokumentasi',
    group: 'Produk & Toko',
    description: 'Kelola foto galeri kampanye & dokumentasi produk.',
  },
  {
    id: 'hero-carousel',
    label: 'Hero Carousel & Ketik',
    group: 'Produk & Toko',
    description: 'Ubah kalimat animasi ketik, foto background desktop & mobile di Hero.',
  },
  {
    id: 'faq',
    label: 'Kelola FAQ (Tanya Jawab)',
    group: 'Produk & Toko',
    description: 'Ubah daftar pertanyaan & jawaban di halaman web.',
  },
  {
    id: 'scent-finder',
    label: 'Kuis Aroma (Scent Finder)',
    group: 'Produk & Toko',
    description: 'Atur pertanyaan, foto, opsi jawaban & bobot kecocokan parfum.',
  },
  {
    id: 'settings',
    label: 'Pengaturan Toko & Kontak',
    group: 'Produk & Toko',
    description: 'Atur WhatsApp admin, media sosial, QRIS & status membership.',
  },
  {
    id: 'orders',
    label: 'Validasi Pesanan & Bukti',
    group: 'Transaksi & Customer',
    description: 'Lihat pesanan masuk, validasi bukti QRIS & kirim resi.',
  },
  {
    id: 'customers',
    label: 'Data User & Customer',
    group: 'Transaksi & Customer',
    description: 'Lihat & kelola akun pelanggan (non-role admin).',
  },
  {
    id: 'members',
    label: 'Member & Loyalty',
    group: 'Transaksi & Customer',
    description: 'Kelola tingkatan member VIP & aturan loyalty.',
  },
  {
    id: 'certificates',
    label: 'Cetak Sertifikat Halal & BPOM',
    group: 'Legalitas & Trust',
    description: 'Kelola dan cetak sertifikat legalitas produk.',
  },
  {
    id: 'profile',
    label: 'Profil & Kata Sandi',
    group: 'Akun Admin',
    description: 'Ubah profil dan kata sandi akun sendiri.',
  },
  {
    id: 'backups',
    label: 'Backup Database',
    group: 'Akun Admin',
    description: 'Lihat riwayat & unduh snapshot backup database.',
  },
  {
    id: 'visual-editor',
    label: 'Editor Visual Halaman Live',
    group: 'Website Live',
    description: 'Ubah teks dan gambar halaman depan secara langsung.',
  },
];

export const DEFAULT_STORE_ADMIN_PERMISSIONS: AdminMenuPermission[] = [
  'overview',
  'catalog',
  'orders',
  'profile',
];

export const ALL_ADMIN_PERMISSION_IDS: AdminMenuPermission[] = ADMIN_MENU_PERMISSIONS.map(
  (item) => item.id
);

export function isAnyAdminRole(role?: string | null): boolean {
  return role === 'ADMIN' || role === 'STORE_ADMIN';
}

export function isSuperAdminRole(role?: string | null): boolean {
  return role === 'ADMIN';
}

export function normalizeAdminPermissions(input?: unknown): AdminMenuPermission[] {
  if (!Array.isArray(input)) return [];
  const validSet = new Set<string>(ALL_ADMIN_PERMISSION_IDS);
  return Array.from(
    new Set(input.filter((item): item is AdminMenuPermission => typeof item === 'string' && validSet.has(item)))
  );
}

export function hasAdminPermission(
  user: { role?: string | null; adminPermissions?: string[] | null } | null | undefined,
  permission: AdminMenuPermission | string
): boolean {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  if (user.role !== 'STORE_ADMIN') return false;
  const perms = normalizeAdminPermissions(user.adminPermissions);
  return perms.includes(permission as AdminMenuPermission);
}

export function getFirstPermittedAdminTab(
  user: { role?: string | null; adminPermissions?: string[] | null } | null | undefined
): AdminMenuPermission | null {
  if (!user) return null;
  if (user.role === 'ADMIN') return 'overview';
  if (user.role !== 'STORE_ADMIN') return null;
  const perms = normalizeAdminPermissions(user.adminPermissions);
  const dashboardOrder = ADMIN_MENU_PERMISSIONS.map((p) => p.id).filter(
    (id) => id !== 'visual-editor'
  );
  return dashboardOrder.find((id) => perms.includes(id)) || null;
}

export function getAdminRoleLabel(role?: string | null): string {
  if (role === 'ADMIN') return 'Super Admin';
  if (role === 'STORE_ADMIN') return 'Admin Toko';
  if (role === 'MEMBER') return 'Member';
  return 'Customer';
}
