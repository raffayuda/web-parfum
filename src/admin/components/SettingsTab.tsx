import React, { useState, useEffect, useRef } from 'react';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/react/Button';
import { Input } from '../../components/ui/react/Input';
import { InteractivePinMap } from '../../components/checkout/InteractivePinMap';
import { MembershipStatusBanner } from './MembershipStatusBanner';
import {
  DEFAULT_ADMIN_CONTACTS,
  DEFAULT_QRIS_CONFIG,
  DEFAULT_SOCIALS,
  formatWaDisplay,
  normalizeWaDigits,
  resolveAdminContacts,
  resolveSocialChannels,
  type AdminContact,
  type SocialChannel,
} from '../../lib/storeSettings';
import { toast } from 'sonner';
import {
  Save,
  Phone,
  Mail,
  MapPin,
  Clock,
  Share2,
  Globe,
  Sparkles,
  CheckCircle2,
  Building,
  Loader2,
  Plus,
  Trash2,
  Star,
  QrCode,
  Upload,
} from 'lucide-react';

function extractCoordsFromMapsText(text: string): { lat: number; lng: number } | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  let decoded = trimmed;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    // keep raw string if malformed URI sequence
  }

  const patterns = [
    /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,
    /@(-?\d+\.\d+),(-?\d+\.\d+)/,
    /[?&](?:q|query|ll|center)=(-?\d+\.\d+)(?:,|%2C|\s)+(-?\d+\.\d+)/i,
    /^(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)$/,
  ];

  for (const regex of patterns) {
    const m = decoded.match(regex);
    if (m) {
      const lat = parseFloat(m[1]);
      const lng = parseFloat(m[2]);
      if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
      }
    }
  }
  return null;
}

export const SettingsTab: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingQris, setIsUploadingQris] = useState(false);
  const [isResolvingMap, setIsResolvingMap] = useState(false);
  const resolveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [form, setForm] = useState<any>({
    brandName: 'OMOO',
    tagline: 'Haute Parfumerie Jakarta — Grasse',
    phone: '+62 21 555 0192',
    whatsappNumber: '6281200000000',
    whatsappDisplay: '+62 812 0000 0000',
    adminContacts: DEFAULT_ADMIN_CONTACTS as AdminContact[],
    email: 'hello@omoo.studio',
    officeTitle: 'Kantor & Studio OMOO',
    street: 'Jl. Senopati No. 42, Kebayoran Baru',
    city: 'Jakarta Selatan 12190',
    country: 'Indonesia',
    mapLat: -6.2297,
    mapLng: 106.8073,
    googleMapsUrl: '',
    hours: 'Senin - Sabtu: 10:00 - 20:00 WIB | Minggu: Janji Temu',
    visitNote: 'Kunjungan dengan janji temu',
    shippingFee: 25000,
    membershipEnabled: true,
    socials: DEFAULT_SOCIALS as SocialChannel[],
    qrisImageUrl: DEFAULT_QRIS_CONFIG.qrisImageUrl,
    qrisMerchantName: DEFAULT_QRIS_CONFIG.qrisMerchantName,
    qrisNmid: DEFAULT_QRIS_CONFIG.qrisNmid,
    instagramHandle: '@omoo.parfums',
    instagramUrl: 'https://www.instagram.com/omoo.parfums/',
    facebookHandle: 'OMOO Parfums',
    facebookUrl: 'https://www.facebook.com/omoo.parfums',
    threadsHandle: '@omoo.parfums',
    threadsUrl: 'https://www.threads.net/@omoo.parfums',
    footerHeadline: 'Perfume made in small batches.\nDiracik perlahan di Jakarta, dari material pilihan.',
    footerEmailNote: 'Kami membalas dalam 1-2 hari kerja.',
    footerSocialHeading: 'Kabar terbaru dan catatan aroma OMOO.',
    copyright: '© 2026 Omoo Parfums. Jakarta, Indonesia. All rights reserved.',
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await api.getSettings();
        if (res.success && res.data) {
          setForm((prev: any) => ({
            ...prev,
            ...res.data,
            adminContacts: resolveAdminContacts(res.data),
            socials: resolveSocialChannels(res.data),
          }));
        }
      } catch (err: any) {
        console.error('Failed to load settings:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const handleChange = (key: string, value: any) => {
    setForm((prev: any) => ({ ...prev, [key]: value }));
  };

  const handleAddAdminContact = () => {
    setForm((prev: any) => {
      const current: AdminContact[] = Array.isArray(prev.adminContacts) ? prev.adminContacts : [];
      return {
        ...prev,
        adminContacts: [
          ...current,
          {
            id: `admin-wa-${Date.now()}`,
            label: `Admin ${current.length + 1}`,
            number: '',
            display: '',
            isPrimary: current.length === 0,
          },
        ],
      };
    });
  };

  const handleUpdateAdminContact = (idx: number, field: keyof AdminContact, value: any) => {
    setForm((prev: any) => {
      const current: AdminContact[] = [...(prev.adminContacts || [])];
      if (!current[idx]) return prev;
      const updated = { ...current[idx], [field]: value };
      if (field === 'number') {
        const prevAuto = formatWaDisplay(current[idx].number);
        if (!current[idx].display || current[idx].display === prevAuto) {
          updated.display = formatWaDisplay(String(value));
        }
      }
      current[idx] = updated;
      const primary = current.find((c) => c.isPrimary) || current[0];
      return {
        ...prev,
        adminContacts: current,
        whatsappNumber: normalizeWaDigits(primary?.number) || prev.whatsappNumber,
        whatsappDisplay: primary?.display || formatWaDisplay(primary?.number) || prev.whatsappDisplay,
      };
    });
  };

  const handleSetPrimaryContact = (idx: number) => {
    setForm((prev: any) => {
      const current: AdminContact[] = (prev.adminContacts || []).map((c: AdminContact, i: number) => ({
        ...c,
        isPrimary: i === idx,
      }));
      const primary = current[idx];
      return {
        ...prev,
        adminContacts: current,
        whatsappNumber: normalizeWaDigits(primary?.number) || prev.whatsappNumber,
        whatsappDisplay: primary?.display || formatWaDisplay(primary?.number) || prev.whatsappDisplay,
      };
    });
  };

  const handleRemoveAdminContact = (idx: number) => {
    setForm((prev: any) => {
      const current: AdminContact[] = prev.adminContacts || [];
      if (current.length <= 1) {
        toast.error('Minimal harus terdapat 1 nomor WhatsApp Admin.');
        return prev;
      }
      const next = current.filter((_: any, i: number) => i !== idx);
      if (!next.some((c) => c.isPrimary) && next.length > 0) {
        next[0] = { ...next[0], isPrimary: true };
      }
      const primary = next.find((c) => c.isPrimary) || next[0];
      return {
        ...prev,
        adminContacts: next,
        whatsappNumber: normalizeWaDigits(primary?.number) || prev.whatsappNumber,
        whatsappDisplay: primary?.display || formatWaDisplay(primary?.number) || prev.whatsappDisplay,
      };
    });
  };

  const handleAddSocial = () => {
    setForm((prev: any) => ({
      ...prev,
      socials: [
        ...(prev.socials || []),
        {
          id: `social-${Date.now()}`,
          platform: 'Instagram',
          handle: '@omoo.parfums',
          url: '',
        },
      ],
    }));
  };

  const handleUpdateSocial = (idx: number, field: keyof SocialChannel, value: string) => {
    setForm((prev: any) => {
      const next = [...(prev.socials || [])];
      if (!next[idx]) return prev;
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, socials: next };
    });
  };

  const handleRemoveSocial = (idx: number) => {
    setForm((prev: any) => ({
      ...prev,
      socials: (prev.socials || []).filter((_: any, i: number) => i !== idx),
    }));
  };

  const handleUploadQrisFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingQris(true);
    try {
      const res = await api.uploadFile(file, 'qris');
      if (res?.success && res.url) {
        setForm((prev: any) => ({ ...prev, qrisImageUrl: res.url }));
        toast.success('Gambar QRIS berhasil diunggah! Jangan lupa klik Simpan Pengaturan.');
      } else {
        toast.error(res?.message || 'Gagal mengunggah foto QRIS.');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Gagal mengunggah foto QRIS.');
    } finally {
      setIsUploadingQris(false);
      e.target.value = '';
    }
  };

  const handleGoogleMapsUrlChange = (rawValue: string) => {
    setForm((prev: any) => ({ ...prev, googleMapsUrl: rawValue }));

    if (resolveTimeoutRef.current) {
      clearTimeout(resolveTimeoutRef.current);
      resolveTimeoutRef.current = null;
    }

    const trimmed = rawValue.trim();
    if (!trimmed) {
      setIsResolvingMap(false);
      return;
    }

    // 1. Try instant client-side extraction (handles full Google Maps URLs or raw "lat, lng")
    const directCoords = extractCoordsFromMapsText(trimmed);
    if (directCoords) {
      setIsResolvingMap(false);
      setForm((prev: any) => ({
        ...prev,
        googleMapsUrl: rawValue,
        mapLat: directCoords.lat,
        mapLng: directCoords.lng,
      }));
      toast.success(`Koordinat peta diperbarui (${directCoords.lat}, ${directCoords.lng})`);
      return;
    }

    // 2. If it's a shortened or full Google Maps URL without visible coords, resolve via backend
    if (/^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|g\.co|(www\.|maps\.)?google\.(com|co\.id))\//i.test(trimmed)) {
      setIsResolvingMap(true);
      resolveTimeoutRef.current = setTimeout(async () => {
        try {
          const res = await api.resolveMapsLink(trimmed);
          if (res.success && res.data?.lat != null && res.data?.lng != null) {
            setForm((prev: any) => ({
              ...prev,
              mapLat: res.data.lat,
              mapLng: res.data.lng,
            }));
            toast.success(`Koordinat peta otomatis ditemukan (${res.data.lat}, ${res.data.lng})`);
          } else {
            toast.error(res.message || 'Koordinat tidak ditemukan dari link tersebut.');
          }
        } catch (err: any) {
          toast.error(err?.message || 'Gagal membaca koordinat dari link Google Maps.');
        } finally {
          setIsResolvingMap(false);
        }
      }, 350);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const normalizedContacts = resolveAdminContacts(form);
      const primary = normalizedContacts.find((c) => c.isPrimary) || normalizedContacts[0];
      const payload = {
        ...form,
        adminContacts: normalizedContacts,
        whatsappNumber: primary?.number || normalizeWaDigits(form.whatsappNumber) || '6281200000000',
        whatsappDisplay: primary?.display || formatWaDisplay(primary?.number) || form.whatsappDisplay,
        socials: Array.isArray(form.socials) ? form.socials : [],
      };
      const res = await api.updateSettings(payload);
      if (res.success) {
        if (res.data) {
          setForm((prev: any) => ({
            ...prev,
            ...res.data,
            adminContacts: resolveAdminContacts(res.data),
            socials: resolveSocialChannels(res.data),
          }));
        }
        toast.success('Pengaturan toko, kontak, QRIS, dan media sosial berhasil diperbarui!');
      } else {
        toast.error(res.message || 'Gagal menyimpan pengaturan');
      }
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan pengaturan');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-16 text-center text-muted text-sm animate-pulse">
        Memuat konfigurasi toko OMOO...
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-4xl">
      {/* Header */}
      <div className="border-b border-line pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[0.65rem] uppercase font-semibold tracking-[0.16em] text-accent block">
            PENGATURAN TOKO & IDENTITAS
          </span>
          <h2 className="font-display text-3xl font-light text-ink mt-1">
            Toko, Kontak, QRIS &amp; Media Sosial
          </h2>
          <p className="text-xs text-muted mt-1">
            Atur kontak WhatsApp admin, saluran media sosial, QRIS pembayaran, dan status fitur membership website.
          </p>
        </div>
        <Button
          type="submit"
          variant="primary"
          isLoading={isSaving}
          icon={<Save className="w-4 h-4" />}
          className="bg-accent text-bg hover:bg-accent/90 shrink-0"
        >
          Simpan Pengaturan
        </Button>
      </div>

      {/* SECTION 0: Toggle Fitur Membership */}
      <MembershipStatusBanner
        onToggled={(nextEnabled) =>
          setForm((prev: any) => ({ ...prev, membershipEnabled: nextEnabled }))
        }
      />

      {/* SECTION 1: Kontak & WhatsApp Concierge */}
      <div className="border border-line bg-surface/20 p-6 space-y-6">
        <div className="flex items-center justify-between gap-4 pb-2 border-b border-line flex-wrap">
          <div className="flex items-center gap-2.5">
            <Phone className="w-4 h-4 text-accent" />
            <div>
              <h3 className="font-display text-lg font-light text-ink">
                1. Kontak Resmi &amp; Nomor WhatsApp Admin
              </h3>
              <p className="text-[0.68rem] text-muted">
                Nomor bertanda &ldquo;Utama&rdquo; digunakan untuk tombol WhatsApp melayang dan konfirmasi pesanan QRIS otomatis.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={handleAddAdminContact}
          >
            Tambah Nomor Admin
          </Button>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="text-[0.65rem] uppercase font-semibold tracking-wider text-muted block mb-1.5">
              Email Resmi Toko
            </label>
            <Input
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="hello@omoo.studio"
              required
            />
          </div>

          <div>
            <label className="text-[0.65rem] uppercase font-semibold tracking-wider text-muted block mb-1.5">
              Telepon Resmi
            </label>
            <Input
              value={form.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              placeholder="+62 21 555 0192"
            />
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-line/60">
          <span className="text-[0.65rem] uppercase font-semibold tracking-wider text-muted block">
            Daftar Nomor WhatsApp Admin ({(form.adminContacts || []).length})
          </span>

          {(form.adminContacts || []).map((contact: AdminContact, idx: number) => (
            <div
              key={contact.id || idx}
              className={`p-4 border space-y-3 ${
                contact.isPrimary ? 'border-accent/60 bg-accent/5' : 'border-line bg-bg/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-[0.62rem] font-mono uppercase text-muted">
                    Admin #{idx + 1}
                  </span>
                  {contact.isPrimary ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[0.58rem] uppercase font-bold tracking-wider bg-accent text-bg">
                      <Star className="w-3 h-3" />
                      Nomor Utama
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSetPrimaryContact(idx)}
                      className="px-2 py-0.5 text-[0.58rem] uppercase font-semibold tracking-wider border border-line hover:border-accent text-muted hover:text-ink cursor-pointer"
                    >
                      Jadikan Utama
                    </button>
                  )}
                </div>

                {(form.adminContacts || []).length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveAdminContact(idx)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[0.62rem] uppercase tracking-wider text-red-600 hover:bg-red-500/10 border border-transparent hover:border-red-500/40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                )}
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                <Input
                  label="Label / Nama Admin"
                  value={contact.label}
                  onChange={(e) => handleUpdateAdminContact(idx, 'label', e.target.value)}
                  placeholder="Contoh: Admin Order / Jakarta"
                />
                <Input
                  label="Nomor WhatsApp (628xxx)"
                  value={contact.number}
                  onChange={(e) => handleUpdateAdminContact(idx, 'number', e.target.value)}
                  placeholder="6281200000000"
                  required
                />
                <Input
                  label="Teks Tampilan"
                  value={contact.display}
                  onChange={(e) => handleUpdateAdminContact(idx, 'display', e.target.value)}
                  placeholder="+62 812 0000 0000"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 2: Alamat & Jam Buka */}
      <div className="border border-line bg-surface/20 p-6 space-y-6">
        <div className="flex items-center gap-2.5 pb-2 border-b border-line">
          <MapPin className="w-4 h-4 text-accent" />
          <h3 className="font-display text-lg font-light text-ink">
            2. Lokasi Studio & Jam Operasional
          </h3>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <div className="md:col-span-3">
            <label className="text-[0.65rem] uppercase font-semibold tracking-wider text-muted block mb-1.5">
              Nama Kantor / Judul Lokasi (Ditampilkan di Halaman Contact)
            </label>
            <Input
              value={form.officeTitle}
              onChange={(e) => handleChange('officeTitle', e.target.value)}
              placeholder="Kantor & Studio OMOO"
              required
            />
          </div>

          <div className="md:col-span-3">
            <label className="text-[0.65rem] uppercase font-semibold tracking-wider text-muted block mb-1.5">
              Alamat Lengkap / Jalan
            </label>
            <Input
              value={form.street}
              onChange={(e) => handleChange('street', e.target.value)}
              placeholder="Jl. Senopati No. 42, Kebayoran Baru"
              required
            />
          </div>

          <div>
            <label className="text-[0.65rem] uppercase font-semibold tracking-wider text-muted block mb-1.5">
              Kota & Kode Pos
            </label>
            <Input
              value={form.city}
              onChange={(e) => handleChange('city', e.target.value)}
              placeholder="Jakarta Selatan 12190"
              required
            />
          </div>

          <div>
            <label className="text-[0.65rem] uppercase font-semibold tracking-wider text-muted block mb-1.5">
              Negara
            </label>
            <Input
              value={form.country}
              onChange={(e) => handleChange('country', e.target.value)}
              placeholder="Indonesia"
              required
            />
          </div>

          <div>
            <label className="text-[0.65rem] uppercase font-semibold tracking-wider text-muted block mb-1.5">
              Catatan Kunjungan
            </label>
            <Input
              value={form.visitNote}
              onChange={(e) => handleChange('visitNote', e.target.value)}
              placeholder="Kunjungan dengan janji temu"
            />
          </div>

          <div className="md:col-span-2">
            <label className="text-[0.65rem] uppercase font-semibold tracking-wider text-muted block mb-1.5">
              Jam Buka / Operasional
            </label>
            <Input
              value={form.hours}
              onChange={(e) => handleChange('hours', e.target.value)}
              placeholder="Senin - Sabtu: 10:00 - 20:00 WIB | Minggu: Janji Temu"
            />
          </div>

          <div>
            <label className="text-[0.65rem] uppercase font-semibold tracking-wider text-muted block mb-1.5">
              Ongkos Kirim Reguler (IDR)
            </label>
            <Input
              type="number"
              min={0}
              step={1000}
              value={form.shippingFee}
              onChange={(e) =>
                setForm((prev: any) => ({ ...prev, shippingFee: Math.max(0, Number(e.target.value) || 0) }))
              }
              placeholder="25000"
              helperText="Gratis otomatis bagi member yang memenuhi syarat Collector VIP."
            />
          </div>

          {/* Office Map Pin Selector */}
          <div className="md:col-span-3 space-y-3 pt-3 border-t border-line/70">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-[0.65rem] uppercase font-semibold tracking-wider text-ink block">
                  Pin Lokasi Peta Kantor (Ditampilkan di Halaman Contact)
                </span>
                <span className="text-[0.68rem] text-muted">
                  Klik atau geser marker di peta untuk mengatur koordinat tepat lokasi kantor perusahaan.
                </span>
              </div>
              <span className="text-[0.68rem] font-mono text-muted">
                {Number(form.mapLat || -6.2297).toFixed(5)}, {Number(form.mapLng || 106.8073).toFixed(5)}
              </span>
            </div>

            <div className="border border-line overflow-hidden h-64">
              <InteractivePinMap
                coordinates={{
                  lat: Number(form.mapLat) || -6.2297,
                  lng: Number(form.mapLng) || 106.8073,
                }}
                onChange={(lat, lng) =>
                  setForm((prev: any) => ({ ...prev, mapLat: lat, mapLng: lng }))
                }
                className="h-64 w-full"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="text-[0.62rem] uppercase font-semibold tracking-wider text-muted block mb-1">
                  Latitude
                </label>
                <Input
                  type="number"
                  step="any"
                  value={form.mapLat}
                  onChange={(e) =>
                    setForm((prev: any) => ({ ...prev, mapLat: parseFloat(e.target.value) || 0 }))
                  }
                />
              </div>
              <div>
                <label className="text-[0.62rem] uppercase font-semibold tracking-wider text-muted block mb-1">
                  Longitude
                </label>
                <Input
                  type="number"
                  step="any"
                  value={form.mapLng}
                  onChange={(e) =>
                    setForm((prev: any) => ({ ...prev, mapLng: parseFloat(e.target.value) || 0 }))
                  }
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[0.62rem] uppercase font-semibold tracking-wider text-muted block">
                    Link Google Maps (Opsional)
                  </label>
                  {isResolvingMap && (
                    <span className="inline-flex items-center gap-1 text-[0.62rem] text-accent">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Mengambil titik...
                    </span>
                  )}
                </div>
                <Input
                  value={form.googleMapsUrl}
                  onChange={(e) => handleGoogleMapsUrlChange(e.target.value)}
                  placeholder="https://maps.app.goo.gl/..."
                  helperText="Tempel link Google Maps (termasuk maps.app.goo.gl) untuk ubah pin peta otomatis."
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: Akun Media Sosial Fleksibel */}
      <div className="border border-line bg-surface/20 p-6 space-y-6">
        <div className="flex items-center justify-between gap-4 pb-2 border-b border-line flex-wrap">
          <div className="flex items-center gap-2.5">
            <Share2 className="w-4 h-4 text-accent" />
            <div>
              <h3 className="font-display text-lg font-light text-ink">
                3. Akun Media Sosial OMOO
              </h3>
              <p className="text-[0.68rem] text-muted">
                Default: Instagram, Facebook, dan Threads. Klik Tambah untuk menambahkan kanal sosial atau toko online lain.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={handleAddSocial}
          >
            Tambah Media Sosial
          </Button>
        </div>

        {(form.socials || []).length === 0 ? (
          <div className="border border-dashed border-line p-6 text-center text-xs text-muted">
            Belum ada akun media sosial. Klik &ldquo;Tambah Media Sosial&rdquo; untuk menambahkan.
          </div>
        ) : (
          <div className="space-y-3">
            {(form.socials || []).map((social: SocialChannel, idx: number) => {
              const presetOptions = ['Instagram', 'Facebook', 'Threads', 'TikTok', 'YouTube', 'X / Twitter', 'Shopee', 'Tokopedia', 'Website'];
              const isPreset = presetOptions.includes(social.platform);

              return (
                <div key={social.id || idx} className="p-4 border border-line bg-bg/50 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[0.62rem] uppercase tracking-wider font-mono text-muted">
                      Kanal #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSocial(idx)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[0.62rem] uppercase tracking-wider text-red-600 hover:bg-red-500/10 border border-transparent hover:border-red-500/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>

                  <div className="grid gap-3 md:grid-cols-3">
                    <div className="space-y-1.5">
                      <label className="text-[0.65rem] uppercase font-semibold tracking-wider text-muted block">
                        Platform
                      </label>
                      <select
                        value={isPreset ? social.platform : '__custom__'}
                        onChange={(e) => {
                          const v = e.target.value;
                          handleUpdateSocial(
                            idx,
                            'platform',
                            v === '__custom__' ? '' : v
                          );
                        }}
                        className="w-full bg-surface border border-line px-3 py-2 text-xs text-ink focus:border-accent outline-none"
                      >
                        {presetOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                        <option value="__custom__">Platform Kustom Lainnya...</option>
                      </select>
                      {!isPreset && (
                        <Input
                          value={social.platform}
                          onChange={(e) => handleUpdateSocial(idx, 'platform', e.target.value)}
                          placeholder="Nama platform (mis. Lemon8)"
                        />
                      )}
                    </div>

                    <Input
                      label="Username / Nama Tampil"
                      value={social.handle}
                      onChange={(e) => handleUpdateSocial(idx, 'handle', e.target.value)}
                      placeholder="@omoo.parfums"
                    />

                    <Input
                      label="URL Profil Lengkap"
                      value={social.url}
                      onChange={(e) => handleUpdateSocial(idx, 'url', e.target.value)}
                      placeholder="https://..."
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION 4: Pengaturan Foto QRIS Pembayaran */}
      <div className="border border-line bg-surface/20 p-6 space-y-6">
        <div className="flex items-center gap-2.5 pb-2 border-b border-line">
          <QrCode className="w-4 h-4 text-accent" />
          <div>
            <h3 className="font-display text-lg font-light text-ink">
              4. Pengaturan QRIS Pembayaran
            </h3>
            <p className="text-[0.68rem] text-muted">
              Unggah foto/gambar QRIS asli toko Anda. Gambar ini akan ditampilkan di halaman checkout pembeli. Jika kosong, sistem otomatis membuat QR dummy.
            </p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-12 items-start">
          <div className="md:col-span-5 space-y-3">
            <div className="border border-line bg-white p-4 flex flex-col items-center justify-center min-h-[240px]">
              {form.qrisImageUrl ? (
                <img
                  src={form.qrisImageUrl}
                  alt="Preview QRIS Toko OMOO"
                  className="max-h-56 w-auto object-contain"
                />
              ) : (
                <div className="text-center text-neutral-500 space-y-2 py-8">
                  <QrCode className="w-12 h-12 mx-auto opacity-40" />
                  <p className="text-xs font-medium">Belum ada foto QRIS kustom</p>
                  <p className="text-[0.65rem] text-neutral-400">
                    Saat ini checkout masih menggunakan generator QR dummy otomatis.
                  </p>
                </div>
              )}
            </div>

            {form.qrisImageUrl && (
              <button
                type="button"
                onClick={() => handleChange('qrisImageUrl', '')}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-red-500/40 bg-red-500/10 hover:bg-red-500/20 text-red-700 dark:text-red-300 text-xs uppercase tracking-wider font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus Foto QRIS Kustom</span>
              </button>
            )}
          </div>

          <div className="md:col-span-7 space-y-4">
            <div className="space-y-2">
              <label className="text-[0.65rem] uppercase font-semibold tracking-wider text-muted block">
                Unggah Foto / Screenshot QRIS Resmi (JPG / PNG / WEBP)
              </label>
              <label className="flex flex-col items-center justify-center gap-2 border border-dashed border-line hover:border-accent bg-bg/60 p-5 text-center cursor-pointer transition-colors">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleUploadQrisFile}
                  disabled={isUploadingQris}
                />
                {isUploadingQris ? (
                  <Loader2 className="w-5 h-5 text-accent animate-spin" />
                ) : (
                  <Upload className="w-5 h-5 text-accent" />
                )}
                <span className="text-xs font-medium text-ink">
                  {isUploadingQris
                    ? 'Memproses & mengunggah gambar QRIS...'
                    : 'Klik untuk memilih foto QRIS dari perangkat'}
                </span>
                <span className="text-[0.64rem] text-muted">
                  Pastikan kode QR terlihat jelas dan tajam agar mudah dipindai aplikasi pembayaran.
                </span>
              </label>
            </div>

            <Input
              label="Atau Tempel URL Gambar QRIS"
              value={form.qrisImageUrl || ''}
              onChange={(e) => handleChange('qrisImageUrl', e.target.value)}
              placeholder="https://... atau data:image/webp;base64,..."
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Nama Merchant QRIS"
                value={form.qrisMerchantName || ''}
                onChange={(e) => handleChange('qrisMerchantName', e.target.value)}
                placeholder="OMOO INDONESIA"
              />
              <Input
                label="Nomor NMID QRIS"
                value={form.qrisNmid || ''}
                onChange={(e) => handleChange('qrisNmid', e.target.value)}
                placeholder="ID102026OMOO01"
              />
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 5: Teks Footer & Hak Cipta */}
      <div className="border border-line bg-surface/20 p-6 space-y-6">
        <div className="flex items-center gap-2.5 pb-2 border-b border-line">
          <Globe className="w-4 h-4 text-accent" />
          <h3 className="font-display text-lg font-light text-ink">
            5. Teks Editorial Footer &amp; Kebijakan
          </h3>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-[0.65rem] uppercase font-semibold tracking-wider text-muted block mb-1.5">
              Slogan / Kalimat Pembuka Footer
            </label>
            <textarea
              value={form.footerHeadline}
              onChange={(e) => handleChange('footerHeadline', e.target.value)}
              rows={2}
              className="w-full bg-surface border border-line p-3 text-sm text-ink outline-none focus:border-accent"
              placeholder="Perfume made in small batches. Diracik perlahan di Jakarta..."
            />
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="text-[0.65rem] uppercase font-semibold tracking-wider text-muted block mb-1.5">
                Catatan Waktu Balas Korespondensi Email
              </label>
              <Input
                value={form.footerEmailNote}
                onChange={(e) => handleChange('footerEmailNote', e.target.value)}
                placeholder="Kami membalas dalam dua hari kerja."
              />
            </div>

            <div>
              <label className="text-[0.65rem] uppercase font-semibold tracking-wider text-muted block mb-1.5">
                Judul Ajakan Media Sosial
              </label>
              <Input
                value={form.footerSocialHeading}
                onChange={(e) => handleChange('footerSocialHeading', e.target.value)}
                placeholder="Kabar terbaru dan catatan aroma OMOO."
              />
            </div>
          </div>

          <div>
            <label className="text-[0.65rem] uppercase font-semibold tracking-wider text-muted block mb-1.5">
              Teks Hak Cipta / Copyright
            </label>
            <Input
              value={form.copyright}
              onChange={(e) => handleChange('copyright', e.target.value)}
              placeholder="© 2026 Omoo Parfums. Jakarta, Indonesia. All rights reserved."
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-4">
        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={isSaving}
          icon={<Save className="w-4 h-4" />}
          className="bg-accent text-bg hover:bg-accent/90"
        >
          Simpan Semua Pengaturan
        </Button>
      </div>
    </form>
  );
};
